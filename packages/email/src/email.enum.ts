/**
 * 邮件平台类型(单方向 enum:key 与 value 都是英文码,无双向指代陷阱)
 * - 中文 label 单独维护(见 EmailPlatformLabels)
 * - service 注册时按 key 索引:`emailProviders[EmailPlatform.smtp]`
 */
export enum EmailPlatform {
  smtp = "smtp",
  aliyun = "aliyun"
}

/** EmailPlatform 中文 label 映射(供前端展示 / 邮件模板场景) */
export const EmailPlatformLabels: Record<EmailPlatform, string> = {
  [EmailPlatform.smtp]: "SMTP",
  [EmailPlatform.aliyun]: "阿里云"
}