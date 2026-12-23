import redis from "./redis.util"

/** Redis 6.0 兼容的一次性消费，读取和删除在同一条 Lua 中完成。 */
export async function consumeRedisValue(key: string): Promise<string | null> {
  const value = await redis.eval(
    "local v = redis.call('GET', KEYS[1]); if v then redis.call('DEL', KEYS[1]); end; return v",
    1,
    key
  )
  return typeof value === "string" ? value : null
}
