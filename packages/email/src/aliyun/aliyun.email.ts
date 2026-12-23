import axios from "axios"
import * as crypto from "crypto"
import { EmailPlatform } from "../email.enum"
import { EmailMessage, EmailProvider, EmailSendError } from "../types"

declare global {
  namespace EnvData {
    interface Data {
      /** 阿里云 AccessKey ID(与 SMS 共用) */
      ALIYUN_ACCESS_KEY_ID: string
      /** 阿里云 AccessKey Secret(与 SMS 共用) */
      ALIYUN_ACCESS_KEY_SECRET: string
      /** 阿里云邮件推送(DM)区域 Endpoint */
      ALIYUN_EMAIL_REGION: string
      /** 发件人邮箱地址(需在阿里云邮件推送后台验证) */
      ALIYUN_EMAIL_ACCOUNT: string
      /** 发件人显示名 */
      ALIYUN_EMAIL_FROM_ALIAS: string
    }
  }
}

interface AliyunConfig {
  accessKeyId: string
  accessKeySecret: string
  region: string
  accountName: string
  fromAlias: string
}

/**
 * 阿里云邮件推送(DirectMail)provider —— 走阿里云 OpenAPI
 * 阿里云文档:https://help.aliyun.com/document_detail/29444.html
 *
 * 共用阿里云 SMS 的 AccessKey(同一阿里云账号)
 */
export class AliyunEmailProvider implements EmailProvider {
  readonly type = EmailPlatform.aliyun
  private config: AliyunConfig

  constructor(config?: Partial<AliyunConfig>) {
    this.config = {
      accessKeyId: config?.accessKeyId ?? process.env["ALIYUN_ACCESS_KEY_ID"] ?? "",
      accessKeySecret:
        config?.accessKeySecret ?? process.env["ALIYUN_ACCESS_KEY_SECRET"] ?? "",
      region: config?.region ?? process.env["ALIYUN_EMAIL_REGION"] ?? "cn-hangzhou",
      accountName: config?.accountName ?? process.env["ALIYUN_EMAIL_ACCOUNT"] ?? "",
      fromAlias: config?.fromAlias ?? process.env["ALIYUN_EMAIL_FROM_ALIAS"] ?? ""
    }
  }

  async send(msg: EmailMessage): Promise<{ messageId?: string }> {
    const params = {
      Action: "SingleSendMail",
      AccountName: this.config.accountName,
      ReplyToAddress: "true",
      AddressType: "1",
      ToAddress: msg.to,
      FromAlias: this.config.fromAlias,
      Subject: msg.subject,
      TextBody: msg.text,
      HtmlBody: msg.html ?? msg.text,
      Format: "JSON",
      Version: "2017-06-22",
      RegionId: this.config.region,
      Timestamp: new Date().toISOString(),
      SignatureMethod: "HMAC-SHA1",
      SignatureVersion: "1.0",
      SignatureNonce: crypto.randomUUID()
    }
    try {
      const sortedQuery = Object.keys(params)
        .sort()
        .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k as keyof typeof params]))}`)
        .join("&")
      const stringToSign = `POST&%2F&${encodeURIComponent(sortedQuery)}`
      const signature = crypto
        .createHmac("sha1", `${this.config.accessKeySecret}&`)
        .update(stringToSign)
        .digest("base64")
      const url = `https://dm.${this.config.region}.aliyuncs.com/?Signature=${encodeURIComponent(signature)}&${sortedQuery}`
      const res = await axios.post(url, undefined, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      })
      if (res.data?.EnvId) {
        return { messageId: res.data.EnvId }
      }
      throw new Error(res.data?.Message ?? "未知错误")
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      throw new EmailSendError(`阿里云邮件推送失败: ${msg}`)
    }
  }
}