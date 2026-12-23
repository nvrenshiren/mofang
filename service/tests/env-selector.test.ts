import { describe, expect, it } from "vitest"
import { getAppEnvironment } from "../env-selector"

describe("Service 环境选择", () => {
  it.each(["local", "dev", "prod"])("选择 %s 配置", value => {
    expect(getAppEnvironment({ APP_ENV: value })).toBe(value)
  })

  it("没有指定环境时使用本机配置", () => {
    expect(getAppEnvironment({})).toBe("local")
  })

  it.each(["test", "preview"])("拒绝将 %s 作为目标环境，不回退到其他连接", value => {
    expect(() => getAppEnvironment({ APP_ENV: value })).toThrow(
      "APP_ENV 必须是 local、dev 或 prod"
    )
  })
})
