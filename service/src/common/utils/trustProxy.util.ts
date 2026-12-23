import { isIP } from "node:net"

/** 仅允许明确的代理地址或网段，缺省不信任转发头。 */
export function parseTrustedProxies(value = ""): false | string[] {
  if (!value.trim() || value.trim() === "false") return false
  const entries = value.split(",").map(entry => entry.trim())
  for (const entry of entries) {
    const [address, prefix, ...extra] = entry.split("/")
    const version = isIP(address)
    const validPrefix =
      prefix === undefined ||
      (/^\d+$/.test(prefix) &&
        Number(prefix) > 0 &&
        Number(prefix) <= (version === 4 ? 32 : 128))
    if (!version || !validPrefix || extra.length)
      throw new Error("TRUST_PROXY 必须是明确的 IP/CIDR 列表，不允许全局信任")
  }
  return entries
}
