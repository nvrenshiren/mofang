import Fastify from "fastify"
import { randomUUID } from "node:crypto"
import envUtil from "../common/utils/env.util"
import { parseTrustedProxies } from "../common/utils/trustProxy.util"

import { registerIdentity } from "./identity"
import { registerRouters } from "./router"

import { registerZodValidator } from "./zod-validator"
import { registerBodyParser } from "./body-parser"
import { registerErrorHandler, registerNotFoundHandler } from "./error-handler"
import { registerCors } from "./cors"
import { registerMultipart } from "./multipart"
import { registerSecurityHeaders } from "./security-headers"
import { registerRateLimit } from "./rate-limit"
import { registerHealthCheck } from "./health-check"
import { registerAccessLog } from "./access-log"

declare global {
  namespace EnvData {
    interface Data {
      MAX_FILE_SIZE: number
      TRUST_PROXY: string
    }
  }
}

/**
 * 完整应用装配:全局层按关注点逐个注册(各自独立文件,app 作为参数传入),
 * 再挂全部 entry 路由(HTTP 层加 `/${apiVersion}` 前缀)。
 */
export async function buildFastifyApp() {
  const app = Fastify({
    requestIdHeader: false,
    genReqId: () => randomUUID(),
    bodyLimit: envUtil.getNumber("MAX_FILE_SIZE", 10) * 1024 * 1024,
    trustProxy: parseTrustedProxies(envUtil.get("TRUST_PROXY"))
  })

  // —— 全局层:逐个关注点注册 ——
  registerAccessLog(app)
  registerZodValidator(app) // ① Zod 参数校验编译器
  registerBodyParser(app) // ② JSON body 解析(容忍空 body)
  registerErrorHandler(app) // ③ 统一错误信封
  registerNotFoundHandler(app) // ④ 404 同构信封
  await registerCors(app)
  await registerMultipart(app)
  await registerSecurityHeaders(app)
  await registerRateLimit(app)
  await registerHealthCheck(app)

  // —— 业务路由 ——
  // 业务路由挂独立封装域:身份解析 hook 只作用于业务路由,不波及健康检查
  await app.register(async scope => {
    registerIdentity(scope)
    registerRouters(scope)
  })

  await app.ready()
  return app
}

export default buildFastifyApp
