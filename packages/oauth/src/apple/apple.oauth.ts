import axios from "axios"
import { importPKCS8, jwtVerify, SignJWT } from "jose"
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
      /** Apple Web Services ID；单端SDK也可使用App ID。 */
      APPLE_CLIENT_ID: string
      /** 可选SDK App ID白名单，逗号分隔，缺省回退APPLE_CLIENT_ID。 */
      APPLE_CLIENT_IDS: string
      /** Apple开发者团队标识。 */
      APPLE_TEAM_ID: string
      /** Sign in with Apple私钥的Key ID。 */
      APPLE_KEY_ID: string
      /** 服务端PKCS8 PEM私钥，支持转义换行，不返回给客户端。 */
      APPLE_PRIVATE_KEY: string
    }
  }
}

interface AppleOAuthConfig {
  clientId: string
  clientIds: string[]
  teamId: string
  keyId: string
  privateKey: string
  /** 仅SDK入口：验证并一次性消费服务端签发的nonce会话。 */
  verifyNonce?: (nonce: string) => boolean | Promise<boolean>
}

/** Apple Web使用code-only query回调；SDK identityToken保留一次性nonce校验。 */
export class AppleOAuthProvider implements BrowserOAuthProvider {
  readonly type = OAuthPlatform.苹果
  readonly browser = { supportsPkce: false, requiresNonce: true }
  private readonly config: AppleOAuthConfig

  constructor(config?: Partial<AppleOAuthConfig>) {
    const clientId = config?.clientId ?? process.env["APPLE_CLIENT_ID"] ?? ""
    this.config = {
      clientId,
      clientIds:
        config?.clientIds ??
        (process.env["APPLE_CLIENT_IDS"] || clientId)
          .split(",")
          .map(id => id.trim())
          .filter(Boolean),
      teamId: config?.teamId ?? process.env["APPLE_TEAM_ID"] ?? "",
      keyId: config?.keyId ?? process.env["APPLE_KEY_ID"] ?? "",
      privateKey: config?.privateKey ?? process.env["APPLE_PRIVATE_KEY"] ?? "",
      verifyNonce: config?.verifyNonce
    }
  }

  isBrowserConfigured(redirectUri?: string) {
    const configured =
      !!this.config.clientId &&
      !!this.config.teamId &&
      !!this.config.keyId &&
      !!this.config.privateKey
    if (!configured) return false
    if (redirectUri !== undefined) {
      try {
        this.assertRedirectUri(redirectUri)
      } catch {
        return false
      }
    }
    return true
  }

  buildAuthorizeUrl(params: OAuthAuthorizeParams): string {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("Apple 登录尚未配置")
    if (!params.state || !params.nonce)
      throw new OAuthVerifyError("Apple 授权缺少 state 或 nonce")
    this.assertRedirectUri(params.redirectUri)
    const url = new URL("https://appleid.apple.com/auth/authorize")
    // Apple要求请求name/email scope时使用form_post；此入口仅身份登录，不请求这些scope。
    url.search = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: params.redirectUri,
      response_type: "code",
      response_mode: "query",
      state: params.state,
      nonce: params.nonce
    }).toString()
    return url.toString()
  }

  private assertRedirectUri(value: string) {
    let url: URL
    try {
      url = new URL(value)
    } catch {
      throw new OAuthVerifyError("Apple 回调必须为已登记的HTTPS域名")
    }
    const hostname = url.hostname.replace(/\.$/, "")
    if (
      url.protocol !== "https:" ||
      url.href.includes("#") ||
      url.username ||
      url.password ||
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      !hostname.includes(".") ||
      /^[\d.]+$/.test(hostname) ||
      hostname.includes(":")
    )
      throw new OAuthVerifyError("Apple 回调必须为已登记的HTTPS域名")
  }

  /** 每次换码生成5分钟client_secret，避免持久化长期开发者令牌。 */
  private async createClientSecret(): Promise<string> {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("Apple 登录尚未配置")
    try {
      const key = await importPKCS8(
        this.config.privateKey.replace(/\\n/g, "\n"),
        "ES256"
      )
      return await new SignJWT({})
        .setProtectedHeader({ alg: "ES256", kid: this.config.keyId })
        .setIssuer(this.config.teamId)
        .setSubject(this.config.clientId)
        .setAudience("https://appleid.apple.com")
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(key)
    } catch {
      throw new OAuthVerifyError("Apple client_secret签名配置无效")
    }
  }

  async exchangeCode(code: string, params: OAuthVerifyParams): Promise<string> {
    if (!params.redirectUri || !params.nonce)
      throw new OAuthVerifyError("Apple 换码缺少回调或nonce")
    this.assertRedirectUri(params.redirectUri)
    const clientSecret = await this.createClientSecret()
    try {
      const { data } = await axios.post<{ id_token?: string; error?: string }>(
        "https://appleid.apple.com/auth/token",
        new URLSearchParams({
          client_id: this.config.clientId,
          client_secret: clientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: params.redirectUri
        }).toString(),
        {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          timeout: 10_000
        }
      )
      if (data.error || typeof data.id_token !== "string" || !data.id_token)
        throw new OAuthVerifyError("Apple 未返回有效identityToken")
      return data.id_token
    } catch (error) {
      if (error instanceof OAuthVerifyError) throw error
      throw new OAuthVerifyError("Apple 换取令牌失败，请重新发起登录")
    }
  }

  async verify(params: OAuthVerifyParams): Promise<OAuthUserProfile> {
    if (!params.nonce) throw new OAuthVerifyError("Apple 登录缺少预期nonce")
    const codeMode = !!params.code
    const audiences = codeMode ? [this.config.clientId] : this.config.clientIds
    if (!audiences.length || audiences.some(id => !id))
      throw new OAuthVerifyError("Apple client ID尚未配置")
    const idToken = codeMode
      ? await this.exchangeCode(params.code!, params)
      : params.idToken
    if (!idToken) throw new OAuthVerifyError("缺少 Apple identityToken")
    let payload
    try {
      payload = (
        await jwtVerify(
          idToken,
          getJwks("https://appleid.apple.com/auth/keys"),
          {
            algorithms: ["RS256"],
            issuer: "https://appleid.apple.com",
            audience: audiences,
            requiredClaims: ["sub", "iss", "aud", "iat", "exp", "nonce"]
          }
        )
      ).payload
    } catch {
      throw new OAuthVerifyError("Apple identityToken校验失败")
    }
    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.aud !== "string" ||
      !audiences.includes(payload.aud) ||
      !Number.isFinite(payload.iat) ||
      payload.iat! > Date.now() / 1000 + 30
    )
      throw new OAuthVerifyError("Apple identityToken缺少有效身份声明")
    if (payload.nonce !== params.nonce)
      throw new OAuthVerifyError("Apple nonce校验失败")
    if (!codeMode) {
      if (!this.config.verifyNonce)
        throw new OAuthVerifyError("未配置Apple nonce校验器(verifyNonce)")
      if (!(await this.config.verifyNonce(params.nonce)))
        throw new OAuthVerifyError("Apple nonce校验失败")
    }
    return {
      openId: payload.sub,
      email: typeof payload.email === "string" ? payload.email : null,
      emailVerified:
        payload.email_verified === true || payload.email_verified === "true"
    }
  }
}
