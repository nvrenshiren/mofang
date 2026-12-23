import { beforeEach, describe, expect, it, vi } from "vitest"
import { RuleEnum } from "@service/enum"
import { OidcError } from "@whzhuke/oidc-client"
import oidc from "../src/services/oidcClient.service"

const fake = vi.hoisted(() => ({
  raw: null as string | null,
  findUnique: vi.fn(),
  userInfo: vi.fn(),
  admin: vi.fn(),
  refresh: vi.fn()
}))

vi.mock("@whzhuke/oidc-client", async importOriginal => ({
  ...await importOriginal<typeof import("@whzhuke/oidc-client")>(),
  createOidcClient: () => ({
    userInfo: fake.userInfo, isProductAdmin: fake.admin, refresh: fake.refresh
  })
}))
vi.mock("../src/services/user.service", () => ({
  default: { model: { findUnique: fake.findUnique } }
}))
vi.mock("../src/common/utils/redis.util", () => ({
  default: {
    get: async () => fake.raw,
    exists: async () => Number(fake.raw !== null),
    del: async () => { fake.raw = null },
    eval: async (_script: string, _count: number, _key: string, expected: string, next?: string) => {
      if (fake.raw !== expected) return 0
      fake.raw = next ?? null
      return 1
    }
  }
}))

const token = { iss: "https://issuer.example", sub: "subject", clientId: "client", expiresIn: 7200 }
const start = (remaining = 60000) => {
  const endsAt = Date.now() + 28800000
  fake.raw = JSON.stringify({ userId: "local", token, expiresAt: Date.now() + remaining, endsAt })
  return endsAt
}

beforeEach(() => {
  vi.resetAllMocks()
  start()
  fake.findUnique.mockResolvedValue({ id: "local", issuer: token.iss, sub: token.sub, rule: "VISITOUR" })
  fake.userInfo.mockResolvedValue({ sub: token.sub })
  fake.admin.mockResolvedValue(true)
  fake.refresh.mockResolvedValue(token)
})

describe("产品 OIDC 会话", () => {
  it("合并同时在途查询，下一次请求重新检查中央标记", async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => oidc.identity("a")))
    expect(results.every(item => item?.rule === RuleEnum.超级管理员)).toBe(true)
    expect(fake.userInfo).toHaveBeenCalledTimes(1)
    expect(fake.admin).toHaveBeenCalledTimes(1)
    fake.admin.mockResolvedValue(false)
    expect((await oidc.identity("a"))?.rule).toBe(RuleEnum.访客)
    expect(fake.admin).toHaveBeenCalledTimes(2)
  })

  it.each(["userinfo", "admin_mark"] as const)("远端 %s 失败拒绝本次访问，恢复后重新核对", async code => {
    const old = fake.raw
    const error = Object.assign(new OidcError("temporarily unavailable"), { code })
    const request = code === "userinfo" ? fake.userInfo : fake.admin
    request.mockRejectedValueOnce(error)
    await expect(oidc.identity("a")).rejects.toBe(error)
    expect(fake.raw).toBe(old)
    expect((await oidc.identity("a"))?.rule).toBe(RuleEnum.超级管理员)
  })

  it("主体不一致清理会话", async () => {
    fake.userInfo.mockResolvedValueOnce({ sub: "other" })
    expect(await oidc.identity("a")).toBeUndefined()
    expect(fake.raw).toBeNull()
    expect(fake.admin).not.toHaveBeenCalled()
  })

  it("并发续期只消费一次，绝对截止时间不后移", async () => {
    const endsAt = start(5000)
    await Promise.all([oidc.identity("a"), oidc.identity("a")])
    expect(fake.refresh).toHaveBeenCalledTimes(1)
    const saved = JSON.parse(fake.raw!)
    expect(saved.endsAt).toBe(endsAt)
    expect(saved.expiresAt).toBeGreaterThan(Date.now() + 60000)
  })

  it("续期期间退出，不可写回新令牌", async () => {
    start(0)
    fake.refresh.mockImplementationOnce(async () => {
      await oidc.logout("a")
      return token
    })
    expect(await oidc.identity("a")).toBeUndefined()
    expect(fake.raw).toBeNull()
  })

  it("续期返回不同主体时拒绝并且不保留会话", async () => {
    start(0)
    fake.refresh.mockResolvedValueOnce({ ...token, sub: "other" })
    await expect(oidc.identity("a")).rejects.toMatchObject({ code: 401 })
    expect(fake.raw).toBeNull()
  })

  it("续期结果未知时不再提交旧刷新凭据", async () => {
    start(0)
    fake.refresh.mockRejectedValueOnce(Object.assign(new OidcError("unavailable"), { code: "refresh" }))
    expect(await oidc.identity("a")).toBeUndefined()
    expect(await oidc.identity("a")).toBeUndefined()
    expect(fake.refresh).toHaveBeenCalledTimes(1)
  })

  it("兼容旧会话并尊重它的 Redis 到期时间", async () => {
    fake.raw = JSON.stringify({ userId: "local", token })
    expect((await oidc.identity("a"))?.id).toBe("local")
    expect(fake.refresh).not.toHaveBeenCalled()
    fake.raw = null
    expect(await oidc.identity("a")).toBeUndefined()
  })
})
