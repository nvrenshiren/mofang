import { FastifyInstance } from "fastify"
import rateLimit from "@fastify/rate-limit"
import envUtil from "../common/utils/env.util"
import redis from "../common/utils/redis.util"

declare global {
  namespace EnvData {
    interface Data {
      RATE_LIMIT_MAX: number
    }
  }
}

/**
 * 限流(复用现有 ioredis 单例做存储):IP/路由级防刷,与 jwt.util 的"登录失败锁账号"业务逻辑互补。
 * redis 异常时放行(skipOnError),不因限流组件故障拖垮业务;超限走 429 + 信封风格 body。
 * enabled = false 时跳过(单测里关掉,使单测不依赖 redis 服务)。
 */
export function registerRateLimit(app: FastifyInstance, enabled = true) {
  if (!enabled) return
  return app.register(rateLimit, {
    max: envUtil.getNumber("RATE_LIMIT_MAX", 600),
    timeWindow: "1 minute",
    redis,
    skipOnError: true,
    errorResponseBuilder: () => ({
      code: 429,
      message: "请求过于频繁，请稍后再试"
    })
  })
}
