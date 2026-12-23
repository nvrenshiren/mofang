import { sha256 } from "@noble/hashes/sha2.js"

/** SHA-256 for browser code, including HTTP previews without Web Crypto. */
export function sha256Bytes(input: Uint8Array): Uint8Array {
  return sha256(input)
}
