import { FastifyError, FastifyInstance } from "fastify"
import { ServiceCode } from "@whzhuke/interface"
import { OidcError } from "@whzhuke/oidc-client"
import { exceptionCommon } from "@whzhuke/common"

/**
 * 统一错误处理:业务异常 / 参数校验失败 / 其它,全部转成 {code,message} 信封(HTTP 200)。
 * controller 与中间件直接 throwBiz/抛 exceptionCommon.Exception,由此集中解包,替代原 response.middleware 的 try/catch。
 */
export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    // OAuth 协议异常:裸返回协议错误形态
    if (error instanceof exceptionCommon.OAuthError) {
      request.errorCategory = "oauth"
      reply.code(error.status)
      return { error: error.error, error_description: error.message }
    }
    reply.code(200)
    if (error instanceof OidcError) {
      request.errorCategory = `oidc.${error.code}`
      return { code: ServiceCode.服务报错, message: "暂时无法确认登录状态，请重试或重新登录" }
    }
    if (error instanceof exceptionCommon.Exception) {
      request.errorCategory = error.code === ServiceCode.未登录 ? "session"
        : error.code === ServiceCode.用户未授权 ? "authorization"
        : error.code === ServiceCode.参数错误 ? "validation" : "business"
      return { code: error.code, message: error.message }
    }
    // 校验失败:Fastify 可能透传我们的 exceptionCommon.Exception,也可能包成 validation 错误,这里兜底
    if (
      error.validation ||
      error.statusCode === 400 ||
      error.code === "FST_ERR_VALIDATION"
    ) {
      request.errorCategory = "validation"
      return { code: ServiceCode.参数错误, message: error.message }
    }
    if (error.code === "P2002") {
      request.errorCategory = "conflict"
      return {
        code: ServiceCode.已存在,
        message: "记录已存在"
      }
    }
    request.errorCategory = /^P\d{4}$/.test(error.code ?? "") ? `prisma.${error.code}` : "internal"
    return { code: ServiceCode.服务报错, message: "服务暂时不可用，请稍后重试" }
  })
}

/**
 * 统一 404:未知路径也走 {code,message} 信封(HTTP 200),
 * 与业务错误同构,前端全局拦截器可统一处理(Fastify 默认 404 是非信封格式)。
 */
export function registerNotFoundHandler(app: FastifyInstance) {
  app.setNotFoundHandler((request, reply) => {
    request.errorCategory = "not_found"
    reply.code(200)
    return {
      code: ServiceCode.不存在,
      message: `接口不存在: ${request.method} ${request.url.split("?")[0]}`
    }
  })
}
