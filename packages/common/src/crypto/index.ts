import crypto from "crypto"

export function md5(key: string) {
  return crypto.createHash("md5").update(key).digest("hex")
}

export function hmacSha1(content: string, key: string) {
  return crypto.createHmac("sha1", key).update(content).digest("hex")
}

/**
 * 字段级加密:AES-256-GCM(身份证号等敏感字段)
 * 密文 Base64(iv + authTag + ciphertext) 入库;key 由调用方注入(env/密钥管理服务)
 */
const FIELD_ALGORITHM = "aes-256-gcm"
const FIELD_IV_LENGTH = 12

export function encryptField(plain: string, key: Buffer): string {
  const iv = crypto.randomBytes(FIELD_IV_LENGTH)
  const cipher = crypto.createCipheriv(FIELD_ALGORITHM, key, iv)
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, encrypted]).toString("base64")
}

/** 解密(encryptField 的逆操作) */
export function decryptField(ciphertext: string, key: Buffer): string {
  const buf = Buffer.from(ciphertext, "base64")
  const iv = buf.subarray(0, FIELD_IV_LENGTH)
  const tag = buf.subarray(FIELD_IV_LENGTH, FIELD_IV_LENGTH + 16)
  const data = buf.subarray(FIELD_IV_LENGTH + 16)
  const decipher = crypto.createDecipheriv(FIELD_ALGORITHM, key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
}

/** 身份证号脱敏:保留前 4 + 后 4,中间打码 */
export function maskIdCard(idCard: string): string {
  if (!idCard || idCard.length < 8) return idCard
  return `${idCard.slice(0, 4)}${"*".repeat(idCard.length - 8)}${idCard.slice(-4)}`
}
