/**
 * 去掉 IPv4-mapped IPv6 前缀(`::ffff:1.2.3.4` → `1.2.3.4`)。
 * 直连(无反代)时 Node socket 地址是这种形态;经反代时 request.ip 已是 X-Forwarded-For 解析出的干净 IP。
 */
export function normalizeIp(ip: string): string {
  return ip.startsWith("::ffff:") ? ip.slice(7) : ip
}
