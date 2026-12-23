import { describe, expect, it } from "vitest"
import { validateServiceEnvironment } from "../env-selector"
import { frontendPort, frontendVersion } from "../../scripts/load-app-env"

const local = {
  APP_ENV: "local", API_VERSION: "v2", PORT: "8310",
  DATABASE_URL: "postgresql://localhost/test", REDIS_HOST: "127.0.0.1",
  API_BASE_URL: "http://127.0.0.1:8310", WEB_BASE_URL: "http://127.0.0.1:5312", ADMIN_BASE_URL: "http://127.0.0.1:5311",
  OIDC_CLIENT_ISSUER: "http://127.0.0.1:8181", OIDC_CLIENT_ID: "test", OIDC_CLIENT_SECRET: crypto.randomUUID(),
  OIDC_CLIENT_REDIRECT_URI: "http://127.0.0.1:8310/v2/oauth/client/callback"
}
describe("启动配置", () => {
  it("允许自定义端口和版本，产品版本独立于用户中心", () => {
    expect(frontendPort("WEB_PORT", "5312")).toBe(5312)
    expect(validateServiceEnvironment({ ...local, OIDC_CLIENT_API_VERSION: "v1" })).toBe(frontendVersion("v2"))
  })
  it.each(["0", "65536", "", "80.5", "-1"])("拒绝非法端口 %s", port => {
    expect(() => frontendPort("ADMIN_PORT", port)).toThrow()
    expect(() => validateServiceEnvironment({ ...local, PORT: port })).toThrow(/PORT/)
  })
  it.each(["v0", "/v1", "v1/", "", "1"])("拒绝非法版本 %s", version => {
    expect(() => frontendVersion(version)).toThrow()
    expect(() => validateServiceEnvironment({ ...local, API_VERSION: version })).toThrow(/API_VERSION/)
  })
  it("回调必须与版本和完整路径一致", () => {
    expect(() => validateServiceEnvironment({ ...local, API_VERSION: "v3" })).toThrow(/REDIRECT_URI/)
    expect(() => validateServiceEnvironment({ ...local, OIDC_CLIENT_REDIRECT_URI: local.OIDC_CLIENT_REDIRECT_URI + "/" })).toThrow()
  })
  it("拒绝非本机 HTTP、无效会话周期和未提供密钥的配置", () => {
    expect(() => validateServiceEnvironment({ ...local, APP_ENV: "prod" })).toThrow()
    expect(() => validateServiceEnvironment({ ...local, SESSION_TTL_SECONDS: "0" })).toThrow()
    expect(() => validateServiceEnvironment({ ...local, OIDC_CLIENT_SECRET: "" })).toThrow(/CLIENT_SECRET/)
  })
})
