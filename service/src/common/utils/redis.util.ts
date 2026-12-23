import Redis from "ioredis"
import envUtil from "./env.util"
import loggerUtil from "./logger.util"
declare global {
  namespace EnvData {
    interface Data {
      REDIS_HOST: string
      REDIS_PORT: number
      REDIS_PASSWORD: string
    }
  }
}
const redis = new Redis({
  host: envUtil.get("REDIS_HOST", "localhost"),
  port: envUtil.getNumber("REDIS_PORT", 6379),
  password: envUtil.get("REDIS_PASSWORD", ""),
  // lazyConnect:导入时不再立即连接(命令首次触发或显式 connectRedis 时才连),
  // 避免模块加载即建连(也免去测试时必须 mock redis)
  lazyConnect: true
})

export default redis

/** 启动时显式建连(fail-fast),与 prismaService.connect() 对称 */
export async function connectRedis() {
  if (redis.status === "wait" || redis.status === "end") {
    await redis.connect()
  }
}

/** 优雅退出时断开 */
export async function closeRedis() {
  if (redis.status !== "end") {
    await redis.quit()
  }
}
// ================== Redis 降级封装 ==================

export async function safeRedisGet(key: string): Promise<string | null> {
  try {
    return await redis.get(key)
  } catch (e) {
    loggerUtil.warn(`[dashboard] Redis GET failed: ${(e as Error).message}`)
    return null
  }
}

export async function safeRedisSetex(
  key: string,
  ttl: number,
  value: string
): Promise<void> {
  try {
    await redis.setex(key, ttl, value)
  } catch (e) {
    loggerUtil.warn(`[dashboard] Redis SETEX failed: ${(e as Error).message}`)
  }
}
