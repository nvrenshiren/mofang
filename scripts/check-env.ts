import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { parseEnv } from "node:util"
import {
  getAppEnvironment, normalizeAppEnvironment, readServiceEnvironment, validateServiceEnvironment
} from "../service/env-selector"
import { frontendPort, frontendVersion } from "./load-app-env"

// 只读检查。各端独立解析，避免 process.loadEnvFile 将某端的值带到另一端。
function check() {
  const root = resolve(import.meta.dirname, "..")
  const target = process.argv[2]
  const profile = target ? normalizeAppEnvironment(target) : getAppEnvironment()
  const env: NodeJS.ProcessEnv = {
    ...readServiceEnvironment(resolve(root, "service/env"), profile),
    ...process.env, APP_ENV: profile
  }
  const version = validateServiceEnvironment(env)
  const callback = new URL(env.OIDC_CLIENT_REDIRECT_URI!)
  const ports = new Set([Number(env.PORT ?? 8410)])
  for (const side of ["admin", "web"]) {
    const file = resolve(root, side, `.env.${profile}`)
    const app = { ...(existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {}), ...process.env }
    const key = side === "admin" ? "ADMIN_PORT" : "WEB_PORT"
    const port = frontendPort(key, app[key])
    if (ports.has(port)) throw new Error(`${key} 与其他进程端口重复`)
    ports.add(port)
    if (frontendVersion(app.API_VERSION) !== version)
      throw new Error(`${side} 与 service 的 API_VERSION 不一致`)
    const local = profile === "local"
    const api = app.API_BASE_URL
    if (api !== callback.origin)
      throw new Error(`${side} 的 API_BASE_URL 与服务回调源不一致`)
    const admin = side === "admin"
    const peer = admin ? "ACCOUNT_WEB_URL" : "ADMIN_WEB_URL"
    if (app[peer] !== (admin ? env.WEB_BASE_URL : env.ADMIN_BASE_URL))
      throw new Error(`${side} 的 ${peer} 与服务端站点来源不一致`)
    const site = new URL((admin ? env.ADMIN_BASE_URL : env.WEB_BASE_URL)!)
    if (local && site.protocol === "http:" &&
        (Number(site.port || 80) !== port || site.hostname !== callback.hostname))
      throw new Error(`${side} 的本地端口或主机与服务端配置不一致`)
  }
  if (profile === "local" && callback.protocol === "http:" &&
      Number(callback.port || 80) !== Number(env.PORT ?? 8410))
    throw new Error("PORT 与本机回调端口不一致")
  console.log(`${profile} 配置一致，产品 API ${version}。未连接数据库、Redis 或用户中心。`)
}
try {
  check()
} catch (error) {
  console.error(error instanceof Error ? error.message : "配置检查失败")
  process.exitCode = 1
}
