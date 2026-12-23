import react from "@vitejs/plugin-react"
import { existsSync, readFileSync, readdirSync } from "fs"
import { join, relative, resolve } from "path"
import { ProxyOptions, defineConfig } from "vite"
import UnoCSS from "unocss/vite"

import { loadAppEnvironment, frontendPort, frontendVersion } from "../scripts/load-app-env"
import { createProxyConfig } from "./viteConfig/proxy"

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

function validateAccountUrl(value: string, requireHttps: boolean) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error("ACCOUNT_WEB_URL 必须是有效的账号站 URL")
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
        ? "ACCOUNT_WEB_URL 必须是生产 HTTPS 地址"
        : "ACCOUNT_WEB_URL 不得包含凭据、query 或 hash"
    )
  }
}

function getPackageS() {
  const result: Record<string, string> = {
    "@/": "/src/"
  }
  const list = readdirSync(packagesPath)
  list.forEach(m => {
    const packageConfig = resolve(packagesPath, `${m}/package.json`)
    if (existsSync(packageConfig)) {
      const { typings, main, module } = JSON.parse(
        readFileSync(resolve(packagesPath, `${m}/package.json`)).toString()
      )
      let entry = "src/index.ts"
      if (!!typings && existsSync(resolve(packagesPath, m, typings))) {
        entry = typings
      }
      if (main && existsSync(resolve(packagesPath, m, main))) {
        entry = main
      }
      if (module && existsSync(resolve(packagesPath, m, module))) {
        entry = module
      }

      result[`@${Key}/${m}`] = resolve(packagesPath, m, entry)
      result[`@${Key}/${m}/`] = resolve(packagesPath, `${m}/`)
      const publicPath = resolve(packagesPath, `${m}/public`)
      if (existsSync(publicPath)) {
        const relativePath = relative(appPath, publicPath)
        copyPath.push({
          from: relativePath,
          to: `./${m}`
        })
      }
    }
  })
  result["@prisma"] = servicePrismaPath
  result["@prisma/"] = `${servicePrismaPath}/`
  return result
}

const copyPath: any[] = []

export default defineConfig(({ mode, command }) => {
  // APP_ENV selects this app's profile; Vite mode only selects build behavior.
  const requestedAppEnv = process.env.APP_ENV || "local"
  const appEnv = normalizeAppEnv(requestedAppEnv)
  loadAppEnvironment(appPath, appEnv)
  const env = process.env
  const port = frontendPort("ADMIN_PORT", env.ADMIN_PORT)
  const version = frontendVersion(env.API_VERSION)
  const productionBuild =
    command === "build" &&
    process.env.NODE_ENV === "production" &&
    appEnv === "prod"
  const accountWebUrl = env.ACCOUNT_WEB_URL || ""

  if (
    command === "build" &&
    mode === "preview" &&
    appEnv !== "local" &&
    !accountWebUrl
  ) {
    throw new Error(
      `Preview mode requires ACCOUNT_WEB_URL in admin/.env.${appEnv} or the build environment`
    )
  }
  if (command === "build" && appEnv === "prod" && !accountWebUrl) {
    throw new Error("生产构建必须配置 ACCOUNT_WEB_URL")
  }
  if (command === "build" && accountWebUrl && (mode === "preview" || appEnv === "prod")) {
    validateAccountUrl(accountWebUrl, appEnv === "prod")
  }

  const ProxyConfig = createProxyConfig(env, appEnv, productionBuild)
  const proxyList = {} as Record<string, string | ProxyOptions>
  Object.keys(ProxyConfig).forEach(it => {
    proxyList[`/${it}/`] = {
      secure: false,
      target: ProxyConfig[it as HOSTKey]?.[appEnv],
      changeOrigin: true,
      rewrite: path => path.replace(`/${it}/`, "/"),
      bypass(req, res, options) {}
    }
  })

  return {
    envDir: false,
    base: "/",
    plugins: [
      UnoCSS({}),
      react({
        babel: {
          plugins: [["@babel/plugin-proposal-decorators", { legacy: !0 }]]
        }
      })
      // basicSsl()
    ],
    define: {
      APP_ENV: JSON.stringify(appEnv),
      API_VERSION: JSON.stringify(version),
      APP_MODE: JSON.stringify(mode),
      nodeDev: JSON.stringify(mode === "development"),
      // C 端账号站独立部署，回跳地址随构建环境注入。
      ACCOUNT_WEB_URL: JSON.stringify(accountWebUrl),
      HOST_ENV: (data => {
        return (e => {
          for (let key in data) {
            e[key] = (item => ({ [appEnv]: item[appEnv] }))(data[key])
          }
          return e
        })({} as Record<string, any>)
      })(ProxyConfig)
    },
    server: {
      host: "0.0.0.0",
      port,
      strictPort: true,
      proxy: proxyList,
      cors: {
        origin: true
      },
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
      rollupOptions: {
        output: {
          chunkFileNames: `${Key}-[hash].js`
        }
      }
    },
    resolve: {
      alias: [
        ...Object.entries(getPackageS()).map(([find, replacement]) => ({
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
