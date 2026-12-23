import { OAuthPlatform } from "../oauth.enum"
import { OAuthProvider } from "../types"
import { WechatOpenOAuthAdapter } from "./wechat-open.oauth"

declare global {
  namespace EnvData {
    interface Data {
      /** 微信开放平台移动应用AppID，与小程序WX_APPID及网站WX_WEB_APPID独立。 */
      WX_OPEN_APPID: string
      /** 微信开放平台移动应用AppSecret，仅服务端使用。 */
      WX_OPEN_APPSECRET: string
    }
  }
}

/** 移动应用SDK授权码经开放平台换token，不使用小程序codeToSession。 */
export class WechatAppOAuthProvider
  extends WechatOpenOAuthAdapter
  implements OAuthProvider
{
  readonly type = OAuthPlatform.微信

  constructor(config?: { appId?: string; secret?: string }) {
    super(
      {
        appId: config?.appId ?? process.env["WX_OPEN_APPID"] ?? "",
        secret: config?.secret ?? process.env["WX_OPEN_APPSECRET"] ?? ""
      },
      "微信App"
    )
  }
}
