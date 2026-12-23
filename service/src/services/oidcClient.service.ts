import { setTimeout as wait } from "node:timers/promises"
import {
  createOidcClient,
  OidcError,
  type OidcSession,
  type OidcClient
} from "@whzhuke/oidc-client"
import { ServiceCode } from "@whzhuke/interface"
import { exceptionCommon } from "@whzhuke/common"
import { RuleEnum } from "@service/enum"
import envUtil from "../common/utils/env.util"
import redis from "../common/utils/redis.util"
import { consumeRedisValue } from "../common/utils/redisConsume.util"
import { generateOpaqueToken, sha256Hex } from "../common/utils/token.util"
import userService from "./user.service"

declare global {
  namespace EnvData {
    interface Data {
      API_BASE_URL: string
      OIDC_CLIENT_ISSUER: string
      OIDC_CLIENT_ID: string
      OIDC_CLIENT_SECRET: string
      OIDC_CLIENT_REDIRECT_URI: string
      OIDC_CLIENT_API_VERSION: string
      WEB_BASE_URL: string
      ADMIN_BASE_URL: string
      SESSION_TTL_SECONDS: number
    }
  }
}

export const secure = process.env.APP_ENV !== "local" ||
  envUtil.get("API_BASE_URL").startsWith("https://")
export const cookiePrefix = (secure ? "__Host-" : "") + sha256Hex(envUtil.get("OIDC_CLIENT_ID")).slice(0, 12)
export const sessionKey = cookiePrefix + "-session"
export const loginKey = cookiePrefix + "-login"

export function browserSession(cookie?: string, name = sessionKey) {
  const value = cookie?.split(";").map(v => v.trim())
    .find(v => v.startsWith(name + "="))?.slice(name.length + 1)
  return value && /^[\w-]{43}$/.test(value) ? value : ""
}

const prefix = `oidc:${envUtil.get("OIDC_CLIENT_ID")}:`

const replaceSession = `
  if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
  redis.call('PSETEX', KEYS[1], ARGV[3], ARGV[2])
  return 1
`

interface ProductSession {
  userId: string
  token: OidcSession
  expiresAt: number
  endsAt: number
}

export default new (class {
  private client?: OidcClient
  // 只合并同一进程内尚未完成的请求，完成即删除，不缓存授权结果。
  private pending = new Map<string, Promise<(ProductSession & { isAdmin: boolean }) | undefined>>()

  private getClient() {
    return (this.client ??= createOidcClient({
      issuer: envUtil.get("OIDC_CLIENT_ISSUER"),
      clientId: envUtil.get("OIDC_CLIENT_ID"),
      clientSecret: envUtil.get("OIDC_CLIENT_SECRET"),
      redirectUri: envUtil.get("OIDC_CLIENT_REDIRECT_URI"),
      legacyApiVersion: envUtil.get("OIDC_CLIENT_API_VERSION", "v1"),
      allowInsecureHttp: process.env.APP_ENV === "local",
      store: {
        save: (key, value, ttl) => redis.setex(prefix + key, ttl, value),
        consume: key => consumeRedisValue(prefix + key)
      }
    }))
  }

  private async loginStep<T>(
    action: (client: OidcClient) => Promise<T>
  ): Promise<T> {
    try {
      return await action(this.getClient())
    } catch (error) {
      if (!(error instanceof OidcError)) throw error
      exceptionCommon.throwBiz(
        error.code === "state" || error.code === "callback"
          ? ServiceCode.参数错误
          : ServiceCode.服务报错,
        error.message
      )
    }
  }

  async buildAuthorizeUrl(sessionId: string): Promise<{ redirectTo: string }> {
    const redirectTo = await this.loginStep(client =>
      client.startLogin(sessionId)
    )
    return { redirectTo }
  }

  async handleCallback(code: string, state: string, sessionId: string) {
    const started = Date.now()
    const token = await this.loginStep(client =>
      client.callback(sessionId, { code, state })
    )
    const profile = await this.loginStep(client => client.userInfo(token))
    if (profile.sub !== token.sub)
      exceptionCommon.throwBiz(ServiceCode.用户未授权, "授权身份不匹配")
    const identity = { issuer: token.iss, sub: token.sub }
    const data = { nickname: profile.nickname ?? null, avatar: profile.picture ?? null }
    const user = await userService.model.upsert({
      where: { issuer_sub: identity },
      create: { ...identity, ...data },
      update: data,
      select: { id: true }
    })
    const id = generateOpaqueToken()
    const maxAge = envUtil.getNumber("SESSION_TTL_SECONDS", 28800)
    const session: ProductSession = {
      userId: user.id, token,
      expiresAt: started + token.expiresIn * 1000,
      endsAt: Date.now() + maxAge * 1000
    }
    await redis.setex(prefix + sha256Hex(id), maxAge, JSON.stringify(session))
    return { id, maxAge }
  }

  private async verifySession(key: string) {
    const client = this.getClient()
    const deadline = Date.now() + 12_000
    while (true) {
      const raw = await redis.get(key)
      if (!raw) return
      // 同一 Redis 下其他实例正在轮换，等待结果，绝不重放旧刷新令牌。
      if (raw.startsWith("refresh:")) {
        if (Date.now() >= deadline) exceptionCommon.throwBiz(ServiceCode.服务报错, "会话正在续期，请重试")
        await wait(75)
        continue
      }
      const session = JSON.parse(raw) as ProductSession
      if (session.endsAt <= Date.now()) return
      // 旧会话没有 expiresAt，沿用它原本的 Redis 过期时间。
      if (session.expiresAt <= Date.now() + 15_000 && session.endsAt > session.expiresAt) {
        const owner = "refresh:" + generateOpaqueToken()
        const claimed = await redis.eval(
          replaceSession,
          1, key, raw, owner, Math.max(1, Math.min(30000, session.endsAt - Date.now()))
        )
        if (!claimed) continue
        const started = Date.now()
        try {
          const token = await client.refresh(session.token)
          if (token.iss !== session.token.iss || token.sub !== session.token.sub ||
              token.clientId !== session.token.clientId)
            exceptionCommon.throwBiz(ServiceCode.未登录, "续期身份不匹配")
          session.token = token
          session.expiresAt = started + token.expiresIn * 1000
          const remaining = session.endsAt - Date.now()
          if (remaining <= 0) return
          // 仅持有标记的请求可以写回，退出或过期后不能重新创建会话。
          const saved = await redis.eval(
            replaceSession,
            1, key, owner, JSON.stringify(session), remaining
          )
          if (!saved) return
        } catch (error) {
          // 续期结果不确定时，旧凭据可能已被消费，不允许自动重复提交。
          await redis.eval(
            "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end",
            1, key, owner
          )
          if (error instanceof OidcError) return
          throw error
        }
      }
      try {
        if ((await client.userInfo(session.token)).sub !== session.token.sub) {
          await redis.del(key)
          return
        }
        const isAdmin = await client.isProductAdmin(session.token)
        return { ...session, isAdmin }
      } catch (error) {
        // userinfo 和 admin_mark 可能是网络故障。拒绝本次访问，保留会话供下次重新校验。
        if (!(error instanceof OidcError) || error.code !== "invalid_tokens") throw error
        await redis.del(key)
        return
      }
    }
  }

  async identity(id: string) {
    const key = prefix + sha256Hex(id)
    let pending = this.pending.get(key)
    if (!pending) {
      pending = this.verifySession(key).finally(() => this.pending.delete(key))
      this.pending.set(key, pending)
    }
    const session = await pending
    if (!session) return
    const { userId, token, isAdmin } = session
    const user = await userService.model.findUnique({
      where: { id: userId }, select: { id: true, issuer: true, sub: true, rule: true }
    })
    if (!user || user.issuer !== token.iss || user.sub !== token.sub || !(await redis.exists(key))) return
    // 中央标记不写入本地角色。撤销后只使用产品显式授予的普通角色。
    const rule: RuleEnum.管理员 | RuleEnum.超级管理员 | RuleEnum.访客 = isAdmin
      ? RuleEnum.超级管理员
      : user.rule === RuleEnum.管理员 ? RuleEnum.管理员 : RuleEnum.访客
    return { id: user.id, rule } as const
  }

  async logout(id: string) {
    await redis.del(prefix + sha256Hex(id))
  }
})()
