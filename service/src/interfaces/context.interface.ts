import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from "http"
import type { Rule } from "../../prisma/generated/client"

/**
 * 请求上下文类型。由 `src/fastify/router.ts` 的 makeCtx 构造;
 * 基础字段来自 FastifyRequest;身份字段(realIp/userId/rule/locked/user)由
 * identity hook / auth 守卫挂到 request 后经 makeCtx 拷入,controller 按 ctx 读取。
 */
export interface Context {
  request: {
    body: object
    query: object
    files: object
  }
  headers: IncomingHttpHeaders
  method: string
  ip: string
  url: string
  path: string
  /** 校验后写入;controller 侧 `ctx.params as ServiceApi.X` 取用 */
  params: unknown
  status: number
  body: unknown

  // 身份字段(identity hook / auth 守卫解析,makeCtx 拷入)
  realIp?: string
  userId?: string
  rule?: Rule
  locked?: boolean
  user?: Awaited<
    ReturnType<typeof import("../services/user.service").default.itemNoPass>
  >

  /** 设置响应头(SSE / 文件下载用):支持 (field, value) 或对象批量 */
  set(field: string | Record<string, string>, value?: string): void
  /** 底层 Node 请求/响应对象(SSE 直写流时用到) */
  req: IncomingMessage
  res: ServerResponse
}
