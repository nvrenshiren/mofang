import axios from "axios"
import { jwtVerify } from "jose"
import { OAuthPlatform } from "../oauth.enum"
import {
  BrowserOAuthProvider,
  OAuthAuthorizeParams,
  OAuthUserProfile,
  OAuthVerifyError,
  OAuthVerifyParams
} from "../types"
import { getJwks } from "../jwks"

declare global {
  namespace EnvData {
    interface Data {
      /** Google SDK ID token允许的client IDs，逗号分隔。 */
      GOOGLE_CLIENT_IDS: string
      /** Google Web OAuth client ID。 */
      GOOGLE_CLIENT_ID: string
      /** Google Web OAuth client secret，仅服务端使用。 */
      GOOGLE_CLIENT_SECRET: string
    }
  }
}

interface GoogleOAuthConfig {
  clientIds: string[]
  clientId: string
  clientSecret: string
}

/** Google Web授权码及SDK ID token校验；账号关联由调用方负责。 */
export class GoogleOAuthProvider implements BrowserOAuthProvider {
  readonly type = OAuthPlatform.谷歌
  readonly browser = { supportsPkce: true, requiresNonce: true }
  private readonly config: GoogleOAuthConfig

  constructor(config?: Partial<GoogleOAuthConfig>) {
    const clientId = config?.clientId ?? process.env["GOOGLE_CLIENT_ID"] ?? ""
    this.config = {
      clientId,
      clientSecret:
        config?.clientSecret ?? process.env["GOOGLE_CLIENT_SECRET"] ?? "",
      clientIds:
        config?.clientIds ??
        (process.env["GOOGLE_CLIENT_IDS"] || clientId)
          .split(",")
          .map(id => id.trim())
          .filter(Boolean)
    }
  }

  isBrowserConfigured(_redirectUri?: string) {
    return !!this.config.clientId && !!this.config.clientSecret
  }

  buildAuthorizeUrl(params: OAuthAuthorizeParams): string {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("Google 登录尚未配置")
    if (!params.state || !params.nonce || !params.codeChallenge)
      throw new OAuthVerifyError("Google 授权缺少 state、nonce 或 PKCE")
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
    url.search = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: params.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state: params.state,
      nonce: params.nonce,
      code_challenge: params.codeChallenge,
      code_challenge_method: "S256"
    }).toString()
    return url.toString()
  }

  async exchangeCode(code: string, params: OAuthVerifyParams): Promise<string> {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("Google 登录尚未配置")
    if (!params.redirectUri || !params.codeVerifier || !params.nonce)
      throw new OAuthVerifyError("Google 换码缺少回调、PKCE 或 nonce")
    try {
      const { data } = await axios.post<{ id_token?: string; error?: string }>(
        "https://oauth2.googleapis.com/token",
        new URLSearchParams({
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: params.redirectUri,
          code_verifier: params.codeVerifier
        }).toString(),
        {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          timeout: 10_000
        }
      )
      if (data.error || typeof data.id_token !== "string" || !data.id_token)
        throw new OAuthVerifyError("Google 未返回有效 id_token")
      return data.id_token
    } catch (error) {
      if (error instanceof OAuthVerifyError) throw error
      throw new OAuthVerifyError("Google 换取令牌失败，请重新发起登录")
    }
  }

  async verify(params: OAuthVerifyParams): Promise<OAuthUserProfile> {
    const codeMode = !!params.code
    const audiences = codeMode ? [this.config.clientId] : this.config.clientIds
    if (!audiences.length || audiences.some(id => !id))
      throw new OAuthVerifyError("Google client ID尚未配置")
    const idToken = codeMode
      ? await this.exchangeCode(params.code!, params)
      : params.idToken
    if (!idToken) throw new OAuthVerifyError("缺少 Google id_token")
    try {
      const { payload } = await jwtVerify(
        idToken,
        getJwks("https://www.googleapis.com/oauth2/v3/certs"),
        {
          algorithms: ["RS256"],
          issuer: ["https://accounts.google.com", "accounts.google.com"],
          audience: audiences,
          requiredClaims: ["sub", "iss", "aud", "iat", "exp"]
        }
      )
      if (
        typeof payload.sub !== "string" ||
        !payload.sub ||
        !Number.isFinite(payload.iat) ||
        payload.iat! > Date.now() / 1000 + 30
      )
        throw new OAuthVerifyError("Google id_token 缺少有效身份声明")
      if (params.nonce && payload.nonce !== params.nonce)
        throw new OAuthVerifyError("Google nonce 校验失败")
      if (
        Array.isArray(payload.aud) &&
        !payload.aud.every(aud => audiences.includes(aud))
      )
        throw new OAuthVerifyError("Google id_token 包含不受信任的aud")
      if (
        (Array.isArray(payload.aud) &&
          payload.aud.length > 1 &&
          !payload.azp) ||
        (payload.azp !== undefined &&
          (typeof payload.azp !== "string" || !audiences.includes(payload.azp)))
      )
        throw new OAuthVerifyError("Google id_token azp 不匹配")
      return {
        openId: payload.sub,
        email: typeof payload.email === "string" ? payload.email : null,
        emailVerified: payload.email_verified === true,
        name: typeof payload.name === "string" ? payload.name : undefined,
        avatar:
          typeof payload.picture === "string" ? payload.picture : undefined
      }
    } catch (error) {
      if (error instanceof OAuthVerifyError) throw error
      throw new OAuthVerifyError("Google id_token 校验失败")
    }
  }
}
