import envUtil from "../common/utils/env.util"

declare global {
  namespace EnvData {
    interface Data {
      API_VERSION: string
    }
  }
}

/** 供路由注册和公开端点构造共同使用，避免控制器反向导入整个路由表。 */
export function apiPrefix(): string {
  const apiVersion = envUtil.get("API_VERSION", "v1")
  return `/${apiVersion}`
}
