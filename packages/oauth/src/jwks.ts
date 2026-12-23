import { createRemoteJWKSet, RemoteJWKSet } from "jose"
import axios from "axios"

/** 进程内按URL复用JWKS解析器；拉取、过期及轮换由jose管理。 */
const cache = new Map<string, RemoteJWKSet>()

/**
 * 获取远程JWKS的jose解析器，避免每请求创建独立缓存。
 * @param url JWKS 端点(Google: https://www.googleapis.com/oauth2/v3/certs
 *            Apple: https://appleid.apple.com/auth/keys)
 */
export function getJwks(url: string): RemoteJWKSet {
  const hit = cache.get(url)
  if (hit) return hit
  const jwks = createRemoteJWKSet(new URL(url))
  cache.set(url, jwks)
  return jwks
}

/** 拉取远程 JSON 通用封装(axios,超时 10s) */
export async function fetchJson<T>(
  url: string,
  headers: Record<string, string> = {}
): Promise<T> {
  const res = await axios.get<T>(url, { headers, timeout: 10_000 })
  return res.data
}
