//甚动，动了必须@群
export declare global {
  type AppEnvironment = "prod" | "dev" | "local"
  type HOSTKey = "api" | "public" | "cdn"
  type HostItem = Partial<Record<AppEnvironment, string>>
  const APP_ENV: AppEnvironment
  const API_VERSION: string
  const APP_MODE: string
  const HOST_ENV: string
  const nodeDev: boolean
  /** C 端 web 应用地址(admin vite define 注入;auth/账号中心独立端) */
  const ACCOUNT_WEB_URL: string
  /** 管理后台地址(web vite define 注入;账号中心返回入口) */
  const ADMIN_WEB_URL: string
  type ProxyConfigType = Partial<Record<HOSTKey, HostItem>>
}
