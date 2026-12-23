import { afterEach, expect, it, vi } from "vitest"
import Fastify from "fastify"
const h = vi.hoisted(() => ({ query: vi.fn(), ping: vi.fn() }))
vi.mock("../src/services/prisma.service", () => ({
  default: { $queryRaw: h.query }
}))
vi.mock("../src/common/utils/redis.util", () => ({ default: { ping: h.ping } }))
import { registerHealthCheck } from "../src/fastify/health-check"
afterEach(() => vi.resetAllMocks())
it.each(["ready", "database", "redis"])(
  "就绪检查 %s 时返回明确状态",
  async state => {
    h.query.mockResolvedValue([{ value: 1 }])
    h.ping.mockResolvedValue("PONG")
    if (state === "database")
      h.query.mockRejectedValue(new Error("private connection"))
    if (state === "redis")
      h.ping.mockRejectedValue(new Error("private connection"))
    const app = Fastify()
    await registerHealthCheck(app)
    try {
      const response = await app.inject("/readyz")
      expect(response.statusCode).toBe(state === "ready" ? 200 : 503)
      expect(response.body).not.toContain("private")
    } finally {
      await app.close()
    }
  }
)
