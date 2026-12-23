import {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  FastifySchema,
  onRequestAsyncHookHandler
} from "fastify"
// 引入 @fastify/multipart 的类型增强(isMultipart()/parts() 挂到 FastifyRequest);插件本体在 fastify/multipart.ts 注册
import "@fastify/multipart"
import { ServiceCode } from "@whzhuke/interface"
import { ipCommon } from "@whzhuke/common"
import serializeDecimal from "../common/utils/serialize.util"
import { Context } from "../interfaces/context.interface"
import { ParsedMultipart } from "../interfaces/fastify.interface"
import { allRouters, apiPrefix } from "../routes/route.table"
import { authGuard, permissionGuard } from "./guards"
import { zodValidate } from "./zod-validator"

/**
 * 解析 multipart 请求:文本字段进 body,文件**不落临时盘**——直接把可读流交给 systemService 直传目标。
 *
 * 用 @fastify/multipart 的 `req.parts()` 异步迭代器(故 multipart.ts 注册时不能开 attachFieldsToBody)。
 * busboy 串行解析:遇到文件部分即返回其未消费的流,由下游同步 pipe 消费;
 * 文件之前出现的文本字段已收进 body(满足 base/system 的 `{ file, path? }`,客户端按惯例字段在前)。
 *
 * ⚠️ 必须手动 `.next()` 驱动迭代器、不能用 `for await`:后者在遇到文件 `return` 时会触发
 * 迭代器的 `.return()` 清理,把还没消费的文件流销毁/暂停,导致下游 pipe 永远等不到数据而挂起。
 */
export async function parseMultipart(
  request: FastifyRequest
): Promise<ParsedMultipart> {
  const body: Record<string, unknown> = {}
  const iterator = request.parts()
  let res = await iterator.next()
  while (!res.done) {
    const part = res.value
    if (part.type === "field") {
      body[part.fieldname] = part.value
      res = await iterator.next()
    } else {
      // 交出活流,不再推进/关闭迭代器,保持文件流可读供下游消费
      return {
        body,
        files: {
          [part.fieldname]: {
            originalFilename: part.filename ?? null,
            mimetype: part.mimetype ?? null,
            stream: part.file
          }
        }
      }
    }
  }
  return { body, files: {} }
}

/** 由 Fastify 的 (request, reply) 构造项目 `Context`。 */
function makeCtx(
  request: FastifyRequest,
  reply: FastifyReply,
  multipart?: ParsedMultipart
): Context {
  const query = request.query ?? {}
  const routeParams = request.params ?? {}

  const body = multipart ? multipart.body : (request.body ?? {})
  const files = multipart ? multipart.files : {}

  return {
    // GET/无 body 时 request.body 为 undefined,兜底成 {}
    request: { body, query, files },
    headers: request.headers,
    method: request.method,
    ip: request.ip,
    url: request.url,
    path: request.url.split("?")[0],
    // 路径参数(RPC 风格基本不用,保留以防万一)
    params: { ...routeParams },
    status: 200,
    body: undefined,
    // 身份字段:identity hook / auth 守卫挂在 request 上,拷入 ctx 供 controller 读取
    realIp: ipCommon.normalizeIp(request.ip),
    userId: request.userId,
    rule: request.rule,
    locked: request.locked,
    user: request.user,
    /** 设响应头:支持 (field, value) 或对象批量(SSE 用) */
    set(field: string | Record<string, string>, value?: string): void {
      if (typeof field === "object") {
        for (const [k, v] of Object.entries(field)) reply.header(k, v)
      } else if (value !== undefined) {
        reply.header(field, value)
      }
    },
    // SSE 直写底层流时用到
    req: request.raw,
    res: reply.raw
  }
}

/**
 * 把现有 `RouterItem[]` 注册到 Fastify。
 *
 * - 参数校验:非上传路由把 Zod schema 挂到 `schema.body`(POST)/`schema.querystring`(GET),
 *   由全局 validatorCompiler 用 Zod 原生校验;上传(multipart)路由不能 JSON-schema 校验,
 *   在 handler 内手动 Zod 校验。
 * - 认证/授权:`isAuth`/`isPermission` 声明式标志翻译成路由级 onRequest 守卫(guards.ts),
 *   在 body 解析/校验**之前**执行;失败 throwBiz 冒泡到 setErrorHandler。
 * - 成功信封 + serializeDecimal 在 handler 内完成。
 * - 前缀只加在 HTTP 路由层;routerItem.path 不带前缀,经 route config.rawPath 供 permissionGuard
 *   匹配 ruleConfig.data,routeMetas 同样用无前缀 path。
 */
export function registerRouters(app: FastifyInstance) {
  const routers = allRouters()
  const prefix = apiPrefix()
  for (const item of routers) {
    // 路由级守卫:登录门禁(isAuth) + 操作权限(isPermission),按需挂载
    const onRequest: onRequestAsyncHookHandler[] = []
    if (item.isAuth) {
      onRequest.push(authGuard(item.isAuth === "info"))
    }
    if (item.isPermission) {
      onRequest.push(permissionGuard)
    }

    const isGet = item.method.toUpperCase() === "GET"
    // 上传路由由 RouterItem.isUpload 显式声明 —— 这类走 multipart,body 不是 JSON,不能挂原生 JSON-schema 校验
    const upload = item.isUpload ?? false
    const schema: FastifySchema | undefined =
      item.params && !upload
        ? isGet
          ? { querystring: item.params }
          : { body: item.params }
        : undefined

    app.route({
      method: item.method.toUpperCase(),
      url: `${prefix}${item.path}`,
      schema,
      config: { rawPath: item.path },
      onRequest: onRequest.length ? onRequest : undefined,
      handler: async (request, reply) => {
        // multipart:用 req.parts() 取出文件可读流后构造 ctx(controller 按 ctx.request.files 读,下游直传不落盘)
        let multipart: ParsedMultipart | undefined
        if (request.isMultipart()) {
          multipart = await parseMultipart(request)
        }

        const ctx = makeCtx(request, reply, multipart)
        request.appCtx = ctx

        // 注入 ctx.params(controller 仍按 `ctx.params as ServiceApi.X` 读取,零改动)
        if (multipart) {
          // 上传:手动 Zod 校验合并后的 字段+文件(失败 → 参数错误)
          const merged = { ...multipart.body, ...multipart.files }
          if (item.params) {
            const r = zodValidate(item.params, merged)
            if (!r.success) throw r.error // 冒泡到 setErrorHandler,统一成 {code:参数错误}
            ctx.params = r.data
          } else {
            ctx.params = merged
          }
        } else {
          // 非上传:Fastify 已原生校验,request.body/query 即校验后的值(含 zod 默认值)
          ctx.params = (isGet ? request.query : request.body) ?? {}
        }

        if (item.isSSE) {
          // SSE 自行接管底层流(本项目当前无 isSSE 路由,留作扩展)
          await item.action(ctx)
          reply.hijack()
          return
        }
        const data = serializeDecimal(await item.action(ctx))
        reply.code(ctx.status || 200)
        return item.isAlone ? data : { code: ServiceCode.成功, data }
      }
    })
  }
}
