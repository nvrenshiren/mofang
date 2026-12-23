import { describe, expect, it } from "vitest"
import {
  sha256Hex,
  generateOpaqueToken,
  pkceS256,
  generateVerificationCode
} from "../src/common/utils/token.util"

describe("token.util", () => {
  it("SHA-256 使用稳定的十六进制摘要", () => {
    expect(sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    )
  })
  it("opaque token 按所需字节生成无填充的 base64url", () => {
    expect(generateOpaqueToken(32)).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })
  it("PKCE S256 与标准验证向量一致", () => {
    expect(pkceS256("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
    )
  })
  it("验证码为六位数字", () => {
    expect(generateVerificationCode()).toMatch(/^\d{6}$/)
  })
})
