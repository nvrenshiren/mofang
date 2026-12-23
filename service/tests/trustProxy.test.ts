import Fastify from "fastify"
import { describe, expect, it } from "vitest"
import { parseTrustedProxies } from "../src/common/utils/trustProxy.util"

describe("代理来源边界", () => {
  it.each([
    "true",
    "*",
    "1",
    "0.0.0.0/0",
    "::/0",
    "127.0.0.1/33",
    "127.0.0.1,"
  ])("拒绝不安全配置 %s", value => {
    expect(() => parseTrustedProxies(value)).toThrow("TRUST_PROXY")
  })
  it.each([
    ["", "127.0.0.1", "127.0.0.1"],
    ["127.0.0.1/32", "192.0.2.5", "192.0.2.5"],
    ["127.0.0.1/32", "127.0.0.1", "198.51.100.8"]
  ])(
    "信任 %s 时来源 %s 的实际 IP 为 %s",
    async (setting, remoteAddress, expected) => {
      const app = Fastify({ trustProxy: parseTrustedProxies(setting) })
      app.get("/", request => ({ ip: request.ip }))
      try {
        const result = await app.inject({
          method: "GET",
          url: "/",
          remoteAddress,
          headers: { "x-forwarded-for": "203.0.113.66, 198.51.100.8" }
        })
        expect(result.json().ip).toBe(expected)
      } finally {
        await app.close()
      }
    }
  )
})
