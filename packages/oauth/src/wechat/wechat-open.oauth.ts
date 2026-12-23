import axios from "axios"
import { OAuthVerifyError, OAuthVerifyParams, OAuthUserProfile } from "../types"

/** 开放平台移动应用与网站应用共用换码协议，各自必须显式提供本应用凭据。 */
export class WechatOpenOAuthAdapter {
  constructor(
    protected readonly config: { appId: string; secret: string },
    private readonly label: string
  ) {}

  isConfigured() {
    return !!this.config.appId && !!this.config.secret
  }

  async verify(params: OAuthVerifyParams): Promise<OAuthUserProfile> {
    if (!this.isConfigured())
      throw new OAuthVerifyError(`${this.label}登录尚未配置`)
    if (!params.code) throw new OAuthVerifyError(`缺少${this.label}授权码code`)
    try {
      const { data: token } = await axios.get<{
        access_token?: string
        openid?: string
        unionid?: string
        errcode?: number
      }>("https://api.weixin.qq.com/sns/oauth2/access_token", {
        params: {
          appid: this.config.appId,
          secret: this.config.secret,
          code: params.code,
          grant_type: "authorization_code"
        },
        timeout: 10_000
      })
      if (
        token.errcode ||
        typeof token.openid !== "string" ||
        !token.openid ||
        typeof token.access_token !== "string" ||
        !token.access_token
      )
        throw new OAuthVerifyError(`${this.label}授权码无效`)
      const { data: user } = await axios.get<{
        openid?: string
        unionid?: string
        nickname?: string
        headimgurl?: string
        errcode?: number
      }>("https://api.weixin.qq.com/sns/userinfo", {
        params: {
          access_token: token.access_token,
          openid: token.openid,
          lang: "zh_CN"
        },
        timeout: 10_000
      })
      if (
        user.errcode ||
        user.openid !== token.openid ||
        (user.unionid && token.unionid && user.unionid !== token.unionid) ||
        (user.unionid !== undefined && typeof user.unionid !== "string") ||
        (token.unionid !== undefined && typeof token.unionid !== "string")
      )
        throw new OAuthVerifyError(`${this.label}用户资料校验失败`)
      return {
        openId: token.openid,
        unionId: user.unionid || token.unionid || null,
        name: typeof user.nickname === "string" ? user.nickname : undefined,
        avatar:
          typeof user.headimgurl === "string" ? user.headimgurl : undefined
      }
    } catch (error) {
      if (error instanceof OAuthVerifyError) throw error
      throw new OAuthVerifyError(`${this.label}登录校验失败，请重新发起登录`)
    }
  }
}
