import _ from "lodash"
import path from "path"
import {
  getAppEnvironment,
  getServiceEnvironmentDirectory,
  loadServiceEnvironment
} from "../../../env-selector"

/**
 * env 字段类型按"就近声明"原则:每个字段在直接调用 envUtil.get/getNumber/assertRequired 的文件中声明
 * 这里不集中声明(便于按关注点分离 + 避免重复)
 */

declare global {
  namespace EnvData {
    interface Data {
      NODE_ENV: string
    }
  }
}

export default new (class {
  rootPath = ""
  constructor() {
    this.rootPath = process.cwd()
    const appEnv = getAppEnvironment()
    process.env.APP_ENV = appEnv
    process.env.STATIC_PATH = path.join(this.rootPath, "./static")
    process.env.UPLOAD_PATH = path.join(this.rootPath, "./upload")
    process.env.WEAPP_PATH = path.join(this.rootPath, "./weapp")
    process.env.CACHE_PATH = path.join(this.rootPath, "./cache")
    process.env.BACKUP_PATH = path.join(this.rootPath, "../../backup")
    process.env.FONT_PATH = path.join(this.rootPath, "./font")
    // 一次性加载 Service 环境配置；外部进程变量优先。
    loadServiceEnvironment(
      getServiceEnvironmentDirectory(this.rootPath),
      appEnv
    )
  }
  public get(name: keyof EnvData.Data, _default: string = ""): string {
    const has = process.env[name]
    return typeof has === "string" && has.length > 0 ? has : _default
  }
  /** 启动期校验必填 env:任一缺失(空值)即抛错,由入口捕获后退出,避免以默认值半残启动 */
  public assertRequired(names: (keyof EnvData.Data)[]) {
    const missing = names.filter(name => !this.get(name))
    if (missing.length) {
      throw new Error(`缺少必填环境变量: ${missing.join(", ")}`)
    }
  }
  public getNumber(name: keyof EnvData.Data, _default: number = 0) {
    const n = this.get(name)
    const num = !_.isEmpty(n) ? _.toNumber(n) : undefined
    const ret = _.defaultTo(num, _default)
    return ret
  }
  public get development() {
    return this.get("NODE_ENV", "development") == "development"
  }

  public get production() {
    return this.get("NODE_ENV", "development") == "production"
  }

  public get debug() {
    return this.development
  }
})()
