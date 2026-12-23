import type { FastifyInstance } from "fastify"
import loggerUtil from "../common/utils/logger.util"
import envUtil from "../common/utils/env.util"

export function registerAccessLog(app: FastifyInstance) {
  const service = envUtil.get("START_SERVER", "service")
  app.decorateRequest("businessCode", undefined)
  app.decorateRequest("errorCategory", undefined)
  app.addHook("onRequest", async (request, reply) => {
    reply.header("X-Request-Id", request.id)
  })
  app.addHook("preSerialization", async (request, _reply, payload) => {
    const code = (payload as { code?: unknown } | null)?.code
    if (typeof code === "number") request.businessCode = code
    return payload
  })
  app.addHook("onResponse", async (request, reply) => {
    const status = reply.statusCode
    const code = request.businessCode
    const failed = status >= 400 || (code !== undefined && code !== 200)
    const level = status >= 500 || code === 500 ? "error" : failed ? "warn" : "info"
    // 只记录路由模板，不记录原始 URL、请求参数、用户或 Cookie。
    loggerUtil[level](JSON.stringify({
      service,
      env: process.env.APP_ENV,
      requestId: request.id,
      method: request.method,
      path: request.routeOptions.url ?? "unmatched",
      httpStatus: status,
      businessCode: code,
      category: request.errorCategory ?? (failed ? "http" : undefined),
      durationMs: Math.round(reply.elapsedTime)
    }))
  })
}
