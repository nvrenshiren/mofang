/**
 * 登录平台类型(双向枚举,中文 key ↔ 英文 value)。
 * 用法同项目 sql.enum.ts 约定:`OAuthPlatform.中文`取英文码,
 * `OAuthPlatform[OAuthPlatform.中文]`取中文label。禁止硬编码字符串字面量。
 */
export enum OAuthPlatform {
  微信 = "WECHAT",
  微信扫码 = "WECHAT_QR",
  苹果 = "APPLE",
  谷歌 = "GOOGLE",
  GitHub = "GITHUB",
  支付宝 = "ALIPAY",
  WECHAT = "微信",
  WECHAT_QR = "微信扫码",
  APPLE = "苹果",
  GOOGLE = "谷歌",
  GITHUB = "GitHub",
  ALIPAY = "支付宝"
}
