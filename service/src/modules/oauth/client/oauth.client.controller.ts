import { Context } from "../../../interfaces/context.interface"
import oidcClientService, { browserSession, secure, cookiePrefix, sessionKey, loginKey } from "../../../services/oidcClient.service"
import envUtil from "../../../common/utils/env.util"
import redis from "../../../common/utils/redis.util"
import { consumeRedisValue } from "../../../common/utils/redisConsume.util"
import { generateOpaqueToken } from "../../../common/utils/token.util"
import { ServiceCode } from "@whzhuke/interface"
import { exceptionCommon } from "@whzhuke/common"

function setCookie(ctx: Context, name: string, id: string, age: number) {
  ctx.set("Set-Cookie", `${name}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? "; Secure" : ""}`)
}

export default new (class {
  config = async () => ({ enabled: true, selfProvider: false })

  login = async (ctx: Context) => {
    const id = generateOpaqueToken()
    const { site } = ctx.params as ServiceApi.OAuth.Client.LOGIN.Params
    const result = await oidcClientService.buildAuthorizeUrl(id)
    await redis.setex(`${cookiePrefix}:login:${id}`, 600, site)
    ctx.set("Cache-Control", "no-store")
    setCookie(ctx, loginKey, id, 600)
    return result
  }

  callback = async (ctx: Context) => {
    ctx.set("Cache-Control", "no-store")
    const { code, state } = ctx.params as ServiceApi.OAuth.Client.CALLBACK.Params
    const id = browserSession(ctx.headers.cookie, loginKey)
    if (!id) exceptionCommon.throwBiz(ServiceCode.参数错误, "请重新发起登录")
    const site = await consumeRedisValue(`${cookiePrefix}:login:${id}`)
    if (site !== "admin" && site !== "web")
      exceptionCommon.throwBiz(ServiceCode.参数错误, "登录已过期")
    const session = await oidcClientService.handleCallback(code, state, id)
    const old = browserSession(ctx.headers.cookie)
    if (old) await oidcClientService.logout(old)
    setCookie(ctx, loginKey, "", 0)
    setCookie(ctx, sessionKey, session.id, session.maxAge)
    ctx.status = 302
    ctx.set("Location", envUtil.get(site === "admin" ? "ADMIN_BASE_URL" : "WEB_BASE_URL"))
    return true
  }

  logout = async (ctx: Context) => {
    const id = browserSession(ctx.headers.cookie)
    if (id) await oidcClientService.logout(id)
    setCookie(ctx, sessionKey, "", 0)
    return true
  }
})()
