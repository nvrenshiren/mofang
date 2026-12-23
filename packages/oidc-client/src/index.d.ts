import type { ServerMetadata } from "openid-client"

export interface OidcStore {
  save(key: string, value: string, ttlSeconds: number): Promise<unknown>
  /** 必须原子地读取并删除，未命中或过期时返回 null。 */
  consume(key: string): Promise<string | null>
}

export interface OidcOptions {
  issuer: string
  clientId: string
  clientSecret: string
  redirectUri: string
  store: OidcStore
  /** 仅用于受控开发环境。 */
  allowInsecureHttp?: boolean
  /** 仅供旧版逐科用户中心兼容。 */
  legacyApiVersion?: string
}

export interface OidcProfile {
  sub: string
  nickname?: string | null
  picture?: string | null
}

/** 只允许保存在可信服务端，禁止直接返回浏览器。 */
export interface OidcSession extends OidcProfile {
  clientId: string
  iss: string
  accessToken: string
  refreshToken: string
  idToken: string
  expiresIn: number
}

export class OidcError extends Error {
  readonly code:
    | "configuration"
    | "discovery"
    | "store"
    | "state"
    | "denied"
    | "callback"
    | "exchange"
    | "invalid_tokens"
    | "userinfo"
    | "refresh"
    | "admin_mark"
    | "end_session"
}

export interface OidcClient {
  metadata(): Promise<
    ServerMetadata & { jwks_uri: string; whzhuke_admin_mark_endpoint?: string }
  >
  startLogin(sessionId: string): Promise<string>
  callback(
    sessionId: string,
    params: URLSearchParams | Record<string, string>
  ): Promise<OidcSession>
  userInfo(session: OidcSession): Promise<OidcProfile>
  refresh(session: OidcSession): Promise<OidcSession>
  isProductAdmin(session: OidcSession): Promise<boolean>
  /** 显式请求用户中心全局登出。产品本地退出不应调用。 */
  endSession(session: OidcSession): Promise<void>
}

export function createOidcClient(options: OidcOptions): OidcClient
