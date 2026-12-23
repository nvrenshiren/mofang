import type { FastifyRequest } from "fastify"
import { ServiceCode } from "@whzhuke/interface"
import { RuleEnum } from "@service/enum"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
  itemNoPass: vi.fn()
}))
vi.mock("../src/services/ruleConfig.service", () => ({
  default: { model: { findMany: mocks.findMany, findFirst: mocks.findFirst } }
}))
vi.mock("../src/services/user.service", () => ({
  default: { itemNoPass: mocks.itemNoPass }
}))

import {
  authGuard,
  clearPermissionCache,
  permissionGuard
} from "../src/fastify/guards"

/** 构造最小 fake request(守卫只读 userId/locked/rule/routeOptions.config) */
const fakeReq = (over: Record<string, unknown> = {}) =>
  ({
    userId: "user-1",
    locked: false,
    rule: RuleEnum.管理员,
    routeOptions: { config: { rawPath: "/admin/land/list" } },
    ...over
  }) as unknown as FastifyRequest

describe("authGuard", () => {
  beforeEach(() => mocks.itemNoPass.mockReset())

  it("无 userId → 未登录", async () => {
    await expect(
      authGuard()(fakeReq({ userId: undefined }))
    ).rejects.toMatchObject({
      code: ServiceCode.未登录
    })
  })

  it("locked → 用户锁定", async () => {
    await expect(authGuard()(fakeReq({ locked: true }))).rejects.toMatchObject({
      code: ServiceCode.用户锁定
    })
  })

  it("访客默认不能进入后台，显式分配菜单后仍需独立授予操作权限", async () => {
    const req = fakeReq({ rule: RuleEnum.访客 })
    mocks.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ data: "menu" })
    await expect(authGuard()(req)).rejects.toMatchObject({ code: ServiceCode.用户未授权 })
    await expect(authGuard()(req)).resolves.toBeUndefined()
    mocks.findMany.mockResolvedValueOnce([])
    await expect(permissionGuard(req)).rejects.toMatchObject({ code: ServiceCode.用户未授权 })
  })
  it("后台缺少角色时禁止进入", async () => {
    await expect(authGuard()(fakeReq({ rule: undefined }))).rejects.toMatchObject({
      code: ServiceCode.用户未授权
    })
  })

  it("已登录管理员且未锁定 → 放行,不查库", async () => {
    await expect(authGuard()(fakeReq())).resolves.toBeUndefined()
    expect(mocks.itemNoPass).not.toHaveBeenCalled()
  })

  it("loadInfo:查库把完整用户挂到 request.user", async () => {
    const user = { id: "user-1", username: "u" }
    mocks.itemNoPass.mockResolvedValue(user)
    const req = fakeReq()
    await authGuard(true)(req)
    expect(mocks.itemNoPass).toHaveBeenCalledWith({ id: "user-1" })
    expect(req.user).toBe(user)
  })

  it("loadInfo:用户不存在 → 不存在", async () => {
    mocks.itemNoPass.mockResolvedValue(null)
    await expect(authGuard(true)(fakeReq())).rejects.toMatchObject({
      code: ServiceCode.不存在
    })
  })
})

describe("permissionGuard", () => {
  beforeEach(() => {
    clearPermissionCache()
    mocks.findMany.mockReset()
    vi.useRealTimers()
  })

  it("超级管理员直过,不查库", async () => {
    await expect(
      permissionGuard(fakeReq({ rule: RuleEnum.超级管理员 }))
    ).resolves.toBeUndefined()
    expect(mocks.findMany).not.toHaveBeenCalled()
  })

  it("path 在权限集内 → 放行;TTL 内二次调用命中缓存不再查库", async () => {
    mocks.findMany.mockResolvedValue([{ data: "/admin/land/list" }])
    const req = fakeReq({ rule: RuleEnum.管理员 })
    await expect(permissionGuard(req)).resolves.toBeUndefined()
    await expect(permissionGuard(req)).resolves.toBeUndefined()
    expect(mocks.findMany).toHaveBeenCalledTimes(1)
  })

  it("path 不在权限集内 → 用户未授权", async () => {
    mocks.findMany.mockResolvedValue([{ data: "/admin/other" }])
    await expect(
      permissionGuard(fakeReq({ rule: RuleEnum.管理员 }))
    ).rejects.toMatchObject({ code: ServiceCode.用户未授权 })
  })

  it("clearPermissionCache 后重新查库", async () => {
    mocks.findMany.mockResolvedValue([{ data: "/admin/land/list" }])
    const req = fakeReq({ rule: RuleEnum.管理员 })
    await permissionGuard(req)
    clearPermissionCache()
    await permissionGuard(req)
    expect(mocks.findMany).toHaveBeenCalledTimes(2)
  })

  it("越过 TTL 后重新查库", async () => {
    vi.useFakeTimers()
    mocks.findMany.mockResolvedValue([{ data: "/admin/land/list" }])
    const req = fakeReq({ rule: RuleEnum.管理员 })
    await permissionGuard(req)
    vi.advanceTimersByTime(31_000)
    await permissionGuard(req)
    expect(mocks.findMany).toHaveBeenCalledTimes(2)
  })
})
