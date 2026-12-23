import dotenv from "dotenv"
import { existsSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"

export type AppEnvironment = "local" | "dev" | "prod"

export function normalizeAppEnvironment(
  value: string | undefined,
  fallback: AppEnvironment = "local"
): AppEnvironment {
  switch (value?.toLowerCase()) {
    case "local":
      return "local"
    case "dev":
      return "dev"
    case "prod":
      return "prod"
    case undefined:
    case "":
      return fallback
    default:
      throw new Error("APP_ENV 必须是 local、dev 或 prod")
  }
}

export function getAppEnvironment(
  env: NodeJS.ProcessEnv = process.env,
  fallback: AppEnvironment = "local"
): AppEnvironment {
  return normalizeAppEnvironment(env.APP_ENV, fallback)
}

/** Service keeps its environment files beside the Service package. */
export function getServiceEnvironmentDirectory(serviceRoot: string): string {
  return resolve(serviceRoot, "env")
}

export function getServiceEnvironmentFile(
  envDirectory: string,
  appEnv: AppEnvironment
): string {
  return join(envDirectory, `${appEnv}.env`)
}

/** Read the selected Service environment file. */
export function readServiceEnvironment(
  envDirectory: string,
  appEnv: AppEnvironment
): Record<string, string> {
  const environment: Record<string, string> = {}
  const baseFile = getServiceEnvironmentFile(envDirectory, appEnv)
  if (existsSync(baseFile)) {
    Object.assign(environment, dotenv.parse(readFileSync(baseFile)))
  }
  return environment
}

/** Load selected env values without replacing process-provided overrides. */
export function loadServiceEnvironment(
  envDirectory: string,
  appEnv: AppEnvironment
): Record<string, string> {
  const processOverrides = new Set(Object.keys(process.env))
  const parsed = readServiceEnvironment(envDirectory, appEnv)
  for (const [key, value] of Object.entries(parsed)) {
    if (!processOverrides.has(key)) process.env[key] = value
  }
  return parsed
}

/** 在连接数据库前检查服务端配置。错误只指明配置键。 */
export function validateServiceEnvironment(env: NodeJS.ProcessEnv) {
  const required = [
    "DATABASE_URL", "REDIS_HOST", "API_BASE_URL", "WEB_BASE_URL", "ADMIN_BASE_URL",
    "OIDC_CLIENT_ISSUER", "OIDC_CLIENT_ID", "OIDC_CLIENT_SECRET"
  ]
  const missing = required.filter(key => !env[key]?.trim())
  if (missing.length) throw new Error(`缺少配置项 ${missing.join(", ")}`)
  for (const key of ["PORT", "REDIS_PORT"]) {
    const port = env[key]
    if (port !== undefined && (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535))
      throw new Error(`${key} 必须是 1 到 65535 之间的整数`)
  }
  if (env.SESSION_TTL_SECONDS !== undefined &&
      (!/^[1-9]\d*$/.test(env.SESSION_TTL_SECONDS) || Number(env.SESSION_TTL_SECONDS) > 604800))
    throw new Error("SESSION_TTL_SECONDS 必须为 1 到 604800 之间的整数")
  if (env.ADMIN_ACCESS_POLICY && !["RBAC", "SUPER_ONLY"].includes(env.ADMIN_ACCESS_POLICY))
    throw new Error("ADMIN_ACCESS_POLICY 必须为 RBAC 或 SUPER_ONLY")
  const version = env.API_VERSION ?? "v1"
  if (!/^v[1-9]\d*$/.test(version)) throw new Error("API_VERSION 应为 v1、v2 等版本段")
  if (!/^v[1-9]\d*$/.test(env.OIDC_CLIENT_API_VERSION ?? "v1"))
    throw new Error("OIDC_CLIENT_API_VERSION 应为 v1、v2 等版本段")
  const local = getAppEnvironment(env) === "local"
  env.OIDC_CLIENT_REDIRECT_URI ||= `${env.API_BASE_URL}/${version}/oauth/client/callback`
  for (const key of ["API_BASE_URL", "WEB_BASE_URL", "ADMIN_BASE_URL", "OIDC_CLIENT_ISSUER", "OIDC_CLIENT_REDIRECT_URI"]) {
    const value = env[key]!
    if (!URL.canParse(value)) throw new Error(`${key} 地址无效`)
    const url = new URL(value)
    const http = local && url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    if ((!http && url.protocol !== "https:") || url.username || url.password || url.search || url.hash)
      throw new Error(`${key} 必须为无凭据和查询串的 HTTPS 地址，仅本机例外`)
    if (key.endsWith("_BASE_URL") && url.origin !== value)
      throw new Error(`${key} 只填写站点源，不带路径和尾斜线`)
    if (key === "OIDC_CLIENT_REDIRECT_URI" && value !== `${env.API_BASE_URL}/${version}/oauth/client/callback`)
      throw new Error("OIDC_CLIENT_REDIRECT_URI 与产品 API_VERSION 或回调路径不匹配")
  }
  if (!/^postgres(?:ql)?:$/.test(URL.canParse(env.DATABASE_URL!) ? new URL(env.DATABASE_URL!).protocol : ""))
    throw new Error("DATABASE_URL 必须为 PostgreSQL 连接串")
  return version
}
