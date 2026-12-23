import { FastifyInstance } from "fastify"
import underPressure from "@fastify/under-pressure"
import prisma from "../services/prisma.service"
import redis from "../common/utils/redis.util"

/** 过载保护 + 健康检查:暴露 GET /healthz(事件循环延迟/内存过高时自动 503)。 */
export function registerHealthCheck(app: FastifyInstance) {
  app.get("/readyz", async (_request, reply) => {
    let timeout: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        Promise.all([prisma.$queryRaw`SELECT 1`, redis.ping()]),
        new Promise((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error("readiness timeout")),
            3000
          )
        })
      ])
      return { status: "ready" }
    } catch {
      return reply.code(503).send({ status: "unavailable" })
    } finally {
      clearTimeout(timeout)
    }
  })
  return app.register(underPressure, {
    exposeStatusRoute: "/healthz",
    maxEventLoopDelay: 1000,
    maxEventLoopUtilization: 0.98
  })
}
