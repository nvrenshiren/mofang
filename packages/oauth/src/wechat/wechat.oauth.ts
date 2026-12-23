import { MiniApp } from "node-easywechat"
import { OAuthPlatform } from "../oauth.enum"
import {
  OAuthProvider,
  OAuthUserProfile,
  OAuthVerifyError,
  OAuthVerifyParams
} from "../types"

declare global {
  namespace EnvData {
    interface Data {
      WX_APPID: string
      WX_APPSECRET: string
      WX_GH: string
      CACHE_PATH: string
    }
  }
}

interface CodeToSessionResult {
  session_key: string
  openid: string
  unionid?: string
}
interface DecryptSessionResult {
  phoneNumber: string
  purePhoneNumber: string
  countryCode: string
  watermark: { appid: string }
}

/**
 * 微信小程序授权登录（移动App使用WechatAppOAuthProvider）:
 * ① code → codeToSession 换 session_key + openid(与微信服务器验证,不可伪造)
 * ② 若带 encryptedData + iv:decryptSession 解密手机号(一并写入 profile.phone)
 * 与 github/google/apple 完全同接口——verify 一次返回完整身份载荷。
 *
 * 配置:支持构造时外部传入;未传字段回退 process.env(WX_APPID / WX_APPSECRET / CACHE_PATH)。
 */
export class WechatOAuthProvider implements OAuthProvider {
  readonly type = OAuthPlatform.微信
  private miniApp: MiniApp | undefined
  private readonly config: {
    appId: string
    secret: string
    cachePath: string
    debug?: boolean
  }

  isConfigured() {
    return !!this.config.appId && !!this.config.secret
  }

  constructor(config?: {
    appId?: string
    secret?: string
    cachePath?: string
    debug?: boolean
  }) {
    this.config = {
      appId: config?.appId ?? process.env["WX_APPID"] ?? "",
      secret: config?.secret ?? process.env["WX_APPSECRET"] ?? "",
      cachePath: config?.cachePath ?? process.env["CACHE_PATH"] ?? "",
      debug: config?.debug
    }
  }

  /** 惰性初始化:首次调用创建 MiniApp,重复幂等(配置变化需重启进程) */
  private getMiniApp(): MiniApp {
    if (!this.miniApp) {
      this.miniApp = new MiniApp({
        app_id: this.config.appId,
        secret: this.config.secret,
        file_cache: {
          path: this.config.cachePath,
          ext: this.config.debug ? ".json" : ".data",
          dirMode: "0o777",
          fileMode: "0o666"
        }
      })
    }
    return this.miniApp
  }

  /** 登录凭证校验:code 换 session_key / openid(与微信服务器验证) */
  private async codeToSession(code: string): Promise<CodeToSessionResult> {
    try {
      const res = await this.getMiniApp().getUtils().codeToSession(code)
      if (typeof res?.openid !== "string" || !res.openid) {
        throw new OAuthVerifyError("微信登录凭证无效")
      }
      return res as unknown as CodeToSessionResult
    } catch (e) {
      if (e instanceof OAuthVerifyError) throw e
      throw new OAuthVerifyError("微信小程序codeToSession失败，请重新发起登录")
    }
  }

  /** 加密数据解密(如手机号):sessionKey + iv + encryptedData */
  private decryptSession(
    sessionKey: string,
    iv: string,
    ciphertext: string
  ): DecryptSessionResult {
    try {
      return this.getMiniApp()
        .getUtils()
        .decryptSession(
          sessionKey,
          iv,
          ciphertext
        ) as unknown as DecryptSessionResult
    } catch {
      throw new OAuthVerifyError("微信数据解密失败")
    }
  }

  /** 统一接口:code(+可选 encryptedData/iv) → 完整身份载荷 */
  async verify(params: OAuthVerifyParams): Promise<OAuthUserProfile> {
    if (!this.isConfigured())
      throw new OAuthVerifyError("微信小程序登录尚未配置")
    const code = params.code
    if (!code) throw new OAuthVerifyError("缺少微信登录凭证 code")

    const session = await this.codeToSession(code)
    const profile: OAuthUserProfile = {
      openId: session.openid,
      unionId: session.unionid || null
    }

    // 微信手机号:客户端 open-type=getPhoneNumber 返回 encryptedData+iv,解密后写入 profile
    if (params.encryptedData && params.iv) {
      const decrypted = this.decryptSession(
        session.session_key,
        params.iv,
        params.encryptedData
      )
      if (
        decrypted.watermark?.appid !== this.config.appId ||
        typeof decrypted.phoneNumber !== "string" ||
        !decrypted.phoneNumber
      )
        throw new OAuthVerifyError("微信手机号数据与当前小程序不匹配")
      profile.phone = decrypted.phoneNumber
      profile.phoneVerified = true
    }

    return profile
  }
}
