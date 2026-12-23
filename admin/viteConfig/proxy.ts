type ConfigEnvironment = Record<string, string | undefined>

const validateProductionUrl = (name: string, value: string) => {
  const url = value ? new URL(value) : null
  if (
    !url ||
    url.protocol !== "https:" ||
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${name} 必须配置为生产 HTTPS 地址`)
  }
}

export function createProxyConfig(
  environment: ConfigEnvironment,
  appEnv: "local" | "dev" | "prod",
  productionBuild: boolean
): ProxyConfigType {
  const apiUrl = environment.API_BASE_URL || ""
  const publicUrl = environment.PUBLIC_BASE_URL || apiUrl
  const cdnUrl = environment.CDN_BASE_URL || apiUrl

  if (!apiUrl) {
    throw new Error(
      `API_BASE_URL must be configured in admin/.env.${appEnv} or the build environment`
    )
  }

  if (!/^https?:\/\//.test(apiUrl) || new URL(apiUrl).origin !== apiUrl) throw Error("API_BASE_URL 必须是 HTTP(S) 根地址")
  if (productionBuild) {
    validateProductionUrl("API_BASE_URL", apiUrl)
    validateProductionUrl("PUBLIC_BASE_URL", publicUrl)
    validateProductionUrl("CDN_BASE_URL", cdnUrl)
  }

  return {
    api: {
      local: apiUrl,
      dev: apiUrl,
      prod: apiUrl
    },
    public: {
      local: publicUrl,
      dev: publicUrl,
      prod: publicUrl
    },
    cdn: {
      local: cdnUrl,
      dev: cdnUrl,
      prod: cdnUrl
    }
  }
}
