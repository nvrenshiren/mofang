import { existsSync } from "node:fs"
import { resolve } from "node:path"

export type AppEnvironment = "local" | "dev" | "prod"

/** Load an app's environment profile from that app's own directory. */
export function loadAppEnvironment(
  appRoot: string,
  appEnv: AppEnvironment
): string | undefined {
  const envFile = resolve(appRoot, `.env.${appEnv}`)
  if (!existsSync(envFile)) return undefined

  // Existing process variables (for example CI values) take precedence.
  process.loadEnvFile(envFile)
  return envFile
}

export function frontendPort(key: "ADMIN_PORT" | "WEB_PORT", value?: string) {
  const port = value ?? (key === "ADMIN_PORT" ? "5411" : "4179")
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535)
    throw new Error(`${key} 必须是 1 到 65535 之间的整数`)
  return Number(port)
}

export function frontendVersion(value = "v1") {
  if (!/^v[1-9]\d*$/.test(value)) throw new Error("API_VERSION 应为 v1、v2 等版本段")
  return value
}
