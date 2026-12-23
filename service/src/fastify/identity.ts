import { FastifyInstance } from "fastify"
import oidcClientService, { browserSession } from "../services/oidcClient.service"

export function registerIdentity(app: FastifyInstance) {
  // 预声明请求装饰,固定对象 shape;值按请求在 hook 内赋值
  app.decorateRequest("userId", undefined)
  app.decorateRequest("rule", undefined)
  app.decorateRequest("locked", undefined)
  app.decorateRequest("user", undefined)

  app.addHook("onRequest", async (request, reply) => {
    reply.header("Cache-Control", "no-store")
    if (request.routeOptions.config.rawPath?.startsWith("/oauth/client/")) return
    const id = browserSession(request.headers.cookie)
    if (!id) return
    const user = await oidcClientService.identity(id)
    if (!user) return
    request.userId = user.id
    request.rule = user.rule
    request.locked = false
  })
}
