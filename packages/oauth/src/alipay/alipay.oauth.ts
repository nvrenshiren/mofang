import axios from "axios"
import {
  constants,
  createPrivateKey,
  createPublicKey,
  randomUUID,
  sign,
  verify,
  type KeyObject
} from "node:crypto"
import { OAuthPlatform } from "../oauth.enum"
import {
  BrowserOAuthProvider,
  OAuthAuthorizeParams,
  OAuthUserProfile,
  OAuthVerifyError,
  OAuthVerifyParams
} from "../types"

declare global {
  namespace EnvData {
    interface Data {
      /** 支付宝开放平台应用ID。 */
      ALIPAY_APP_ID: string
      /** 应用RSA私钥PEM（PKCS8或PKCS1），支持转义换行。 */
      ALIPAY_PRIVATE_KEY: string
      /** 支付宝RSA公钥PEM（SPKI或PKCS1），用于强制响应验签；非应用公钥。 */
      ALIPAY_PUBLIC_KEY: string
    }
  }
}

interface AlipayOAuthConfig {
  appId: string
  privateKey: string
  alipayPublicKey: string
}
const tokenPath = "/v3/alipay/system/oauth/token"

/** 支付宝OpenAPI v3，固定生产网关及RSA2公钥模式；不接证书模式或客户端提供的用户ID。 */
export class AlipayOAuthProvider implements BrowserOAuthProvider {
  readonly type = OAuthPlatform.支付宝
  readonly browser = {
    supportsPkce: false,
    requiresNonce: false,
    codeParameter: "auth_code" as const
  }
  private readonly config: AlipayOAuthConfig
  private keys?: { privateKey: KeyObject; alipayPublicKey: KeyObject }

  constructor(config?: Partial<AlipayOAuthConfig>) {
    this.config = {
      appId: config?.appId ?? process.env["ALIPAY_APP_ID"] ?? "",
      privateKey: config?.privateKey ?? process.env["ALIPAY_PRIVATE_KEY"] ?? "",
      alipayPublicKey:
        config?.alipayPublicKey ?? process.env["ALIPAY_PUBLIC_KEY"] ?? ""
    }
  }

  private getKeys() {
    if (this.keys) return this.keys
    try {
      const privatePem = this.config.privateKey.replace(/\\n/g, "\n")
      const publicPem = this.config.alipayPublicKey.replace(/\\n/g, "\n")
      if (
        !/-----BEGIN (?:RSA )?PRIVATE KEY-----/.test(privatePem) ||
        !/-----BEGIN (?:RSA )?PUBLIC KEY-----/.test(publicPem)
      )
        throw new Error()
      const privateKey = createPrivateKey(privatePem)
      const alipayPublicKey = createPublicKey(publicPem)
      if (
        privateKey.asymmetricKeyType !== "rsa" ||
        alipayPublicKey.asymmetricKeyType !== "rsa"
      )
        throw new Error()
      this.keys = { privateKey, alipayPublicKey }
      return this.keys
    } catch {
      throw new OAuthVerifyError("支付宝RSA2公钥模式配置无效")
    }
  }

  isBrowserConfigured(_redirectUri?: string) {
    if (
      !this.config.appId ||
      !this.config.privateKey ||
      !this.config.alipayPublicKey
    )
      return false
    try {
      this.getKeys()
      return true
    } catch {
      return false
    }
  }

  buildAuthorizeUrl(params: OAuthAuthorizeParams): string {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("支付宝登录尚未配置")
    if (!params.state) throw new OAuthVerifyError("支付宝授权缺少state")
    const url = new URL(
      "https://openauth.alipay.com/oauth2/publicAppAuthorize.htm"
    )
    // 身份登录仅申请auth_base，不收集非必要的实名、手机号等资料。
    url.search = new URLSearchParams({
      app_id: this.config.appId,
      scope: "auth_base",
      redirect_uri: params.redirectUri,
      state: params.state
    }).toString()
    return url.toString()
  }

  async verify(params: OAuthVerifyParams): Promise<OAuthUserProfile> {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("支付宝登录尚未配置")
    if (!params.code) throw new OAuthVerifyError("缺少支付宝授权码code")
    const body = JSON.stringify({
      grant_type: "authorization_code",
      code: params.code
    })
    const auth = `app_id=${this.config.appId},nonce=${randomUUID()},timestamp=${Date.now()}`
    const keys = this.getKeys()
    const signature = sign(
      "RSA-SHA256",
      Buffer.from(`${auth}\nPOST\n${tokenPath}\n${body}\n`),
      { key: keys.privateKey, padding: constants.RSA_PKCS1_PADDING }
    ).toString("base64")
    try {
      const response = await axios.post<string>(
        `https://openapi.alipay.com${tokenPath}`,
        body,
        {
          headers: {
            Authorization: `ALIPAY-SHA256withRSA ${auth},sign=${signature}`,
            "Content-Type": "application/json",
            Accept: "application/json",
            "alipay-request-id": randomUUID()
          },
          responseType: "text",
          transformResponse: [(value: string) => value],
          maxContentLength: 1024 * 1024,
          maxRedirects: 0,
          timeout: 10_000
        }
      )
      if (response.status !== 200)
        throw new OAuthVerifyError("支付宝登录校验失败，请重新发起登录")
      const timestamp = response.headers["alipay-timestamp"]
      const nonce = response.headers["alipay-nonce"]
      const responseSignature = response.headers["alipay-signature"]
      // 与官方v3 SDK一致：使用响应头原值和未经JSON重序列化的正文验签，不猜测时间戳单位。
      if (
        typeof response.data !== "string" ||
        ![timestamp, nonce, responseSignature].every(
          value =>
            typeof value === "string" &&
            value.length > 0 &&
            !/[\r\n]/.test(value)
        ) ||
        !verify(
          "RSA-SHA256",
          Buffer.from(`${timestamp}\n${nonce}\n${response.data}\n`),
          { key: keys.alipayPublicKey, padding: constants.RSA_PKCS1_PADDING },
          Buffer.from(responseSignature as string, "base64")
        )
      )
        throw new OAuthVerifyError("支付宝响应验签失败")
      const payload = JSON.parse(response.data) as {
        open_id?: unknown
        user_id?: unknown
        access_token?: unknown
      }
      const openId =
        typeof payload.open_id === "string" && payload.open_id.trim()
          ? payload.open_id
          : typeof payload.user_id === "string" && payload.user_id.trim()
            ? payload.user_id
            : undefined
      if (
        !openId ||
        typeof payload.access_token !== "string" ||
        !payload.access_token
      )
        throw new OAuthVerifyError("支付宝未返回有效用户身份")
      return { openId }
    } catch (error) {
      if (error instanceof OAuthVerifyError) throw error
      // 不返回Axios请求配置、签名内容、访问令牌或平台原始响应。
      throw new OAuthVerifyError("支付宝登录校验失败，请重新发起登录")
    }
  }
}
