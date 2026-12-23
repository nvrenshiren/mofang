import nodemailer, { type Transporter } from "nodemailer"
import { EmailPlatform } from "../email.enum"
import { EmailMessage, EmailProvider, EmailSendError } from "../types"

declare global {
  namespace EnvData {
    interface Data {
      /** SMTP 服务器地址,例:smtp.qq.com:465 */
      SMTP_HOST: string
      /** SMTP 端口(SSL 通常 465;STARTTLS 通常 587) */
      SMTP_PORT: number
      /** SMTP 用户名(通常就是发件邮箱地址) */
      SMTP_USER: string
      /** SMTP 密码 / 应用专用密码(QQ 邮箱、163 邮箱需在设置中生成) */
      SMTP_PASSWORD: string
      /** 发件人邮箱(可与 SMTP_USER 一致;也可自定义显示名 "团队 <noreply@x.com>") */
      SMTP_FROM: string
    }
  }
}

interface SmtpConfig {
  host: string
  port: number
  user: string
  password: string
  from: string
}

/**
 * SMTP 邮件发送器(nodemailer 实现):通用 SMTP 协议,
 * 可对接 QQ 邮箱 / 163 邮箱 / Gmail / 企业邮箱 / 自建邮件服务器
 *
 * 配置:支持构造时外部传入;未传字段回退 process.env:
 *   SMTP_HOST=smtp.qq.com
 *   SMTP_PORT=465
 *   SMTP_USER=xxx@qq.com
 *   SMTP_PASSWORD=应用专用密码
 *   SMTP_FROM=xxx@qq.com(或 "团队 <noreply@x.com>")
 */
export class SmtpEmailProvider implements EmailProvider {
  readonly type = EmailPlatform.smtp
  private transporter: Transporter
  private config: SmtpConfig

  constructor(config?: Partial<SmtpConfig>) {
    this.config = {
      host: config?.host ?? process.env["SMTP_HOST"] ?? "",
      port: config?.port ?? (Number(process.env["SMTP_PORT"]) || 465),
      user: config?.user ?? process.env["SMTP_USER"] ?? "",
      password: config?.password ?? process.env["SMTP_PASSWORD"] ?? "",
      from:
        config?.from ??
        process.env["SMTP_FROM"] ??
        process.env["SMTP_USER"] ??
        ""
    }
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.port === 465, // SSL
      auth: {
        user: this.config.user,
        pass: this.config.password
      }
    })
  }

  async send(msg: EmailMessage): Promise<{ messageId?: string }> {
    try {
      const info = await this.transporter.sendMail({
        from: this.config.from,
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
        html: msg.html
      })
      return { messageId: info.messageId }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      throw new EmailSendError(`SMTP 发送失败: ${msg}`)
    }
  }
}
