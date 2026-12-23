import crypto from "crypto"

/** sha256 hex */
export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex")
}

/** 不透明令牌(base64url,≥128bit) */
export function generateOpaqueToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString("base64url")
}

/** PKCE S256( RFC 7636:sha256 后 base64url) */
export function pkceS256(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url")
}

/** 6 位数字验证码 */
export function generateVerificationCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0")
}
