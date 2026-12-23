import { describe, expect, it } from "vitest"
import { ipCommon } from "@whzhuke/common"

describe("normalizeIp", () => {
  it("剥离 IPv4-mapped IPv6 前缀", () => {
    expect(ipCommon.normalizeIp("::ffff:192.168.1.10")).toBe("192.168.1.10")
    expect(ipCommon.normalizeIp("::ffff:127.0.0.1")).toBe("127.0.0.1")
  })

  it("普通 IPv4 原样返回", () => {
    expect(ipCommon.normalizeIp("10.0.0.1")).toBe("10.0.0.1")
  })

  it("纯 IPv6 不破坏", () => {
    expect(ipCommon.normalizeIp("::1")).toBe("::1")
    expect(ipCommon.normalizeIp("2001:db8::1")).toBe("2001:db8::1")
  })

  it("空串安全", () => {
    expect(ipCommon.normalizeIp("")).toBe("")
  })
})
