import * as Dysmsapi20170525 from "@alicloud/dysmsapi20170525"
import { $OpenApiUtil } from "@alicloud/openapi-core"

// @alicloud/dysmsapi20170525 是 CJS 包(module.exports = 命名空间对象)。
// 运行时形态随加载器不同:
//   - node ESM(vite build 产物):   ns.default = 构造器
//   - tsx/esbuild(dev):            ns = { __esModule, default: {..., default: 构造器}, module.exports }
// 统一取 `ns.default?.default || ns.default`,两种形态都覆盖。
// 类型从 d.ts 的 `export default class Client` 取。
type DysmsapiClientType = InstanceType<typeof Dysmsapi20170525.default>
function getDysmsapiClientCtor(): new (
  config: $OpenApiUtil.Config
) => DysmsapiClientType {
  const ns = Dysmsapi20170525 as unknown as {
    default?: {
      default?: new (config: $OpenApiUtil.Config) => DysmsapiClientType
    }
  }
  return (
    ns.default?.default ||
    (ns.default as unknown as new (
      config: $OpenApiUtil.Config
    ) => DysmsapiClientType)
  )
}

declare global {
  namespace EnvData {
    interface Data {
      SMS_ACCESS_KEY_ID: string
      SMS_ACCESS_KEY_SECRET: string
      SMS_SIGN_NAME: string
      SMS_TEMPLATE_CODE: string
      SMS_REGION_ID: string
    }
  }
}

interface SmsConfig {
  accessKeyId: string
  accessKeySecret: string
  endpoint: string
}

/**
 * 阿里云短信服务:
 * 配置支持实例化时外部传入(new SmsService({...}) 或 setConfig({...}));
 * 未传字段回退 process.env(SMS_ACCESS_KEY_ID / SMS_ACCESS_KEY_SECRET)。
 */
export class SmsService {
  client: DysmsapiClientType | undefined
  private config: SmsConfig

  constructor(config?: Partial<SmsConfig>) {
    this.config = {
      accessKeyId:
        config?.accessKeyId ?? process.env["SMS_ACCESS_KEY_ID"] ?? "",
      accessKeySecret:
        config?.accessKeySecret ?? process.env["SMS_ACCESS_KEY_SECRET"] ?? "",
      endpoint: config?.endpoint ?? "dysmsapi.aliyuncs.com"
    }
  }

  /** 惰性初始化:首次创建 Client,重复调用幂等(配置变化需重启进程);参数未传回退 env */
  setConfig(config?: Partial<SmsConfig>) {
    if (!this.client) {
      this.config = {
        accessKeyId: config?.accessKeyId ?? this.config.accessKeyId,
        accessKeySecret: config?.accessKeySecret ?? this.config.accessKeySecret,
        endpoint: config?.endpoint ?? this.config.endpoint
      }
      this.client = new (getDysmsapiClientCtor())(
        new $OpenApiUtil.Config({
          accessKeyId: this.config.accessKeyId,
          accessKeySecret: this.config.accessKeySecret,
          endpoint: this.config.endpoint
        })
      )
    }
    return this
  }

  /** 确保 client 已初始化(未显式 setConfig 时按 env 惰性初始化) */
  private ensureClient(): DysmsapiClientType {
    this.setConfig()
    return this.client!
  }

  /**
   * 发送验证码短信
   * @param phone 手机号
   * @param code 验证码
   * @param signName 短信签名(已审核)
   * @param templateCode 模板 Code(已审核,含 ${code} 变量)
   */
  async sendCode(
    phone: string,
    code: string,
    signName: string,
    templateCode: string
  ) {
    const request = new Dysmsapi20170525.SendSmsRequest({
      phoneNumbers: phone,
      signName,
      templateCode,
      templateParam: JSON.stringify({ code })
    })
    const res = await this.ensureClient().sendSms(request)
    return {
      bizId: res.body?.bizId,
      code: res.body?.code,
      message: res.body?.message,
      requestId: res.body?.requestId
    }
  }
}
export const AliyunSmsService = new SmsService()
