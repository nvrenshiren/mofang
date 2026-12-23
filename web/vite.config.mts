import react from "@vitejs/plugin-react"
import { existsSync, readFileSync, readdirSync } from "fs"
import { join, resolve } from "path"
import { defineConfig } from "vite"
import tailwindcss from "@tailwindcss/vite"

import { loadAppEnvironment, frontendPort, frontendVersion } from "../scripts/load-app-env"

/** C 端(auth 登录/注册/授权 + user 账号中心)独立构建,与 admin 管理后台分离 */
const Key = "whzhuke"
const appPath = process.cwd()
const root = join(appPath, "../")
const packagesPath = join(root, "./packages")
const servicePrismaPath = join(root, "service", "prisma")

function normalizeAppEnv(value: string): AppEnvironment {
  switch (value.toLowerCase()) {
    case "local":
      return "local"
    case "dev":
      return "dev"
    case "prod":
      return "prod"
    default:
      throw new Error("APP_ENV 必须是 local、dev 或 prod")
  }
}

function validateAdminWebUrl(value: string, requireHttps: boolean) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error("ADMIN_WEB_URL 必须是有效的管理后台 URL")
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (requireHttps &&
      (url.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
  ) {
    throw new Error(
      requireHttps
        ? "ADMIN_WEB_URL 必须是生产 HTTPS 地址"
        : "ADMIN_WEB_URL 不得包含凭据、query 或 hash"
    )
  }
}

function getPackageAliases() {
  const result: Record<string, string> = { "@/": "/src/" }
  for (const m of readdirSync(packagesPath)) {
    const pkgJson = resolve(packagesPath, `${m}/package.json`)
    if (!existsSync(pkgJson)) continue
    const { typings, main, module } = JSON.parse(
      readFileSync(pkgJson).toString()
    )
    let entry = "src/index.ts"
    if (typings && existsSync(resolve(packagesPath, m, typings)))
      entry = typings
    if (main && existsSync(resolve(packagesPath, m, main))) entry = main
    if (module && existsSync(resolve(packagesPath, m, module))) entry = module
    result[`@${Key}/${m}`] = resolve(packagesPath, m, entry)
  }
  return result
}

export default defineConfig(({ mode, command }) => {
  // APP_ENV selects this app's profile; Vite mode only selects build behavior.
  const requestedAppEnv = process.env.APP_ENV || "local"
  const appEnv = normalizeAppEnv(requestedAppEnv)
  loadAppEnvironment(appPath, appEnv)
  const env = process.env
  const port = frontendPort("WEB_PORT", env.WEB_PORT)
  const version = frontendVersion(env.API_VERSION)
  const account = env.WEB_ACCOUNT === "true"
  const proxyTarget = account ? env.API_BASE_URL || "" : ""
  const adminWebUrl = account ? env.ADMIN_WEB_URL || "" : ""
  if (account) {
    if (!/^https?:\/\//.test(proxyTarget) || new URL(proxyTarget).origin !== proxyTarget)
      throw Error("API_BASE_URL 必须是 HTTP(S) 根地址")
    if (command === "build" && appEnv === "prod") validateAdminWebUrl(proxyTarget, true)
    validateAdminWebUrl(adminWebUrl, appEnv === "prod")
  }

  return {
    envDir: false,
    base: "/",
    plugins: [tailwindcss(), react()],
    define: {
      APP_ENV: JSON.stringify(appEnv),
      WEB_ACCOUNT: JSON.stringify(account),
      API_VERSION: JSON.stringify(version),
      APP_MODE: JSON.stringify(mode),
      nodeDev: JSON.stringify(mode === "development"),
      // 管理后台地址
      HOST_ENV: { api: { [appEnv]: proxyTarget } },
      ADMIN_WEB_URL: JSON.stringify(adminWebUrl)
    },
    server: {
      host: "0.0.0.0",
      port,
      strictPort: true,
      proxy: account ? {
        [`/${version}/`]: {
          secure: false,
          target: proxyTarget,
          changeOrigin: true
        }
      } : undefined,
      cors: { origin: true },
      allowedHosts: !0
    },
    preview: {
      proxy: {},
      host: "0.0.0.0",
      port,
      strictPort: true
    },
    build: {
      minify: "esbuild",
      sourcemap: true,
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          manualChunks: { three: ["three"] },
          chunkFileNames: `${Key}-[hash].js`
        }
      }
    },
    resolve: {
      alias: [
        ...Object.entries(getPackageAliases()).map(([find, replacement]) => ({
          find,
          replacement
        })),
        {
          find: /^@service\/enum$/,
          replacement: resolve(servicePrismaPath, "sql.enum.ts")
        }
      ],
      preserveSymlinks: false
    }
  }
})
