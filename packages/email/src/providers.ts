import { EmailPlatform } from "./email.enum"
import { EmailProvider } from "./types"
import { SmtpEmailProvider } from "./smtp/smtp.email"
import { AliyunEmailProvider } from "./aliyun/aliyun.email"

/**
 * 注册 provider 到 packages/email 的全局注册表(platform → provider 实例)
 * 调用方:service/src/common/utils/email.providers.ts(单例化)
 *
 * 阿里云与 SMTP 二选一:由 EMAIL_PROVIDER env 决定默认走哪个
 */
export const emailProviders: Record<EmailPlatform, EmailProvider> = {
  [EmailPlatform.smtp]: new SmtpEmailProvider(),
  [EmailPlatform.aliyun]: new AliyunEmailProvider()
}