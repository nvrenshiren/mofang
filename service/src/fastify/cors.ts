import { FastifyInstance } from "fastify"
import cors from "@fastify/cors"
import envUtil from "../common/utils/env.util"

export function registerCors(app: FastifyInstance) {
  const sites = [envUtil.get("WEB_BASE_URL"), envUtil.get("ADMIN_BASE_URL")]
  for (const site of sites) {
    const url = new URL(site)
    if (url.origin !== site || !(url.protocol === "https:" ||
      (process.env.APP_ENV === "local" && url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))))
      throw new Error("请配置有效的 Web 和 Admin 站点源")
  }
  app.addHook("onRequest", async (req, reply) => {
    if (req.method === "POST" && !sites.includes(req.headers.origin ?? ""))
      return reply.code(403).send({ code: 403, message: "请求来源无效" })
  })
  return app.register(cors, {
    origin: sites,
    credentials: true,
    exposedHeaders: ["Authorization", "X-Request-Id"]
  })
}
