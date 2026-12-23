import { OAuthPlatform } from "./oauth.enum"

/** 第三方登录校验通过后的统一身份载荷(与 provider 无关) */
export interface OAuthUserProfile {
  /** provider 稳定唯一 id(GitHub 数字 id / Google sub / Apple sub / 微信 openid) */
  openId: string
  /** 跨应用统一 id(仅微信多应用体系有;其它 provider 无) */
  unionId?: string | null
  /** 邮箱(可能为 null:Github 未公开 / Apple 用户拒绝) */
  email?: string | null
  /** 邮箱是否已由 provider 验证 */
  emailVerified?: boolean
  /** 手机号(微信 decryptSession 可拿到;其它 provider 无) */
  phone?: string | null
  /** 手机号是否已由 provider 验证(微信视为已验证) */
  phoneVerified?: boolean
  /** 显示名 */
  name?: string | null
  /** 头像 */
  avatar?: string | null
}

/** 三方登录校验器统一接口:输入客户端一次性凭证,输出稳定身份 */
export interface OAuthProvider {
  readonly type: OAuthPlatform
  /** 校验凭证并返回稳定身份;校验失败抛 OAuthVerifyError */
  verify(params: OAuthVerifyParams): Promise<OAuthUserProfile>
}

/** 浏览器授权由 Service 管理一次性 state/nonce；包仅负责平台协议。 */
export interface BrowserOAuthProvider extends OAuthProvider {
  readonly browser: {
    supportsPkce: boolean
    requiresNonce: boolean
    codeParameter?: "code" | "auth_code"
  }
  isBrowserConfigured(redirectUri?: string): boolean
  buildAuthorizeUrl(params: OAuthAuthorizeParams): string
}

export interface OAuthAuthorizeParams {
  redirectUri: string
  state: string
  codeChallenge?: string
  nonce?: string
}

export interface OAuthVerifyParams {
  /** 浏览器 OAuth / 微信 App/小程序的一次性授权码 */
  code?: string
  codeVerifier?: string
  redirectUri?: string
  /** Google/Apple OIDC:JWT 形式的 id_token / identityToken */
  idToken?: string
  /** 服务端授权会话的预期 nonce；Google/Apple Web及Apple SDK必填。 */
  nonce?: string
  /** 客户端来源元数据；App/小程序适配器及凭据由Service按入口选择。 */
  source?: string
  /** 微信手机号解密参数(与 code 搭配) */
  encryptedData?: string
  iv?: string
}

/** 校验失败统一错误(带可读 message,controller 据此 throwBiz) */
export class OAuthVerifyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "OAuthVerifyError"
  }
}
