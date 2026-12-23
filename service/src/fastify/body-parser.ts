import { FastifyError, FastifyInstance, FastifyRequest } from "fastify"
import Qs from "qs"

/**
 * body 解析:覆盖 / 补齐 Fastify 默认解析器,容忍空 body。
 *
 * 1) application/json:默认解析器在 body 为空时直接抛 400("Body cannot be empty..."),
 *    而本项目大量「全可选参数」POST 路由(如 /land/index、/land/type/list)客户端会发空 body,旧的 Koa 管线是容忍的。
 *    空/空白 body → {},交给后续 Zod 校验(可选字段全部走默认值)。
 *
 * 2) application/x-www-form-urlencoded:Fastify 默认**不带**该解析器 → 表单编码 POST 直接 415
 *    (Unsupported Media Type)。旧 Koa 管线两种 Content-Type 都吃;admin 的 @whzhuke/common
 *    `requestCommon.post`(如经纪人搜索 /base/user/search)正是 form-urlencoded,迁移后漏注册导致 415。
 *    用 qs 解析(支持嵌套/数组),同样容忍空 body → {}。
 *
 * (multipart/form-data 是流式,另由 @fastify/multipart 处理,见 multipart.ts。)
 */

type ContentTypeDone = (err: FastifyError | null, body?: unknown) => void

/** 空 body 容忍的解析器工厂:trim 后空 → {};否则用 parse 解析,失败置 400 交给 setErrorHandler。 */
const tolerantParser =
  (parse: (text: string) => unknown) =>
  (_req: FastifyRequest, body: string, done: ContentTypeDone) => {
    const text = body.trim()
    if (!text) return done(null, {})
    try {
      done(null, parse(text))
    } catch (err) {
      const error = Object.assign(
        err instanceof Error ? err : new Error(String(err)),
        { statusCode: 400, code: "FST_ERR_CTP_INVALID_JSON_BODY" }
      )
      done(error, undefined)
    }
  }

export function registerBodyParser(app: FastifyInstance) {
  app.addContentTypeParser(
    "application/json",
    { parseAs: "string" },
    tolerantParser(JSON.parse)
  )
  app.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string" },
    tolerantParser(Qs.parse)
  )
}
