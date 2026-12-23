import { OAuthPlatform } from "../oauth.enum"
import {
  BrowserOAuthProvider,
  OAuthAuthorizeParams,
  OAuthVerifyError
} from "../types"
import { WechatOpenOAuthAdapter } from "./wechat-open.oauth"

declare global {
  namespace EnvData {
    interface Data {
      /** 微信开放平台网站应用AppID，独立于移动应用和小程序。 */
      WX_WEB_APPID: string
      /** 微信开放平台网站应用AppSecret，仅服务端使用。 */
      WX_WEB_APPSECRET: string
    }
  }
}

export class WechatQrOAuthProvider
  extends WechatOpenOAuthAdapter
  implements BrowserOAuthProvider
{
  readonly type = OAuthPlatform.微信扫码
  readonly browser = { supportsPkce: false, requiresNonce: false }

  constructor(config?: { appId?: string; secret?: string }) {
    super(
      {
        appId: config?.appId ?? process.env["WX_WEB_APPID"] ?? "",
        secret: config?.secret ?? process.env["WX_WEB_APPSECRET"] ?? ""
      },
      "微信扫码"
    )
  }

  isBrowserConfigured(_redirectUri?: string) {
    return this.isConfigured()
  }

  buildAuthorizeUrl(params: OAuthAuthorizeParams): string {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("微信扫码登录尚未配置")
    if (!params.state) throw new OAuthVerifyError("微信扫码授权缺少state")
    const url = new URL("https://open.weixin.qq.com/connect/qrconnect")
    url.search = new URLSearchParams({
      appid: this.config.appId,
      redirect_uri: params.redirectUri,
      response_type: "code",
      scope: "snsapi_login",
      state: params.state
    }).toString()
    url.hash = "wechat_redirect"
    return url.toString()
  }
}
