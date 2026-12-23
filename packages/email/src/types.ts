import { EmailPlatform } from "./email.enum"

/** 邮件消息载荷(与 provider 无关) */
export interface EmailMessage {
  /** 收件人邮箱地址 */
  to: string
  /** 邮件主题 */
  subject: string
  /** 邮件正文(纯文本,模板由调用方渲染) */
  text: string
  /** 邮件正文(HTML,可选) */
  html?: string
}

/** 邮件发送器统一接口:输入消息,输出发送结果 */
export interface EmailProvider {
  readonly type: EmailPlatform
  /** 发送邮件;失败抛 EmailSendError */
  send(msg: EmailMessage): Promise<{ messageId?: string }>
}

/** 发送失败统一错误 */
export class EmailSendError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "EmailSendError"
  }
}