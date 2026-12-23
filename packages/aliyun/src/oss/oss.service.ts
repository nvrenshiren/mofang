import alioss from "ali-oss"

declare global {
  namespace EnvData {
    interface Data {
      OSS_BUCKET: string
      OSS_ACCESS_KEY_ID: string
      OSS_ACCESS_KEY_SECRET: string
      OSS_CDN_URL: string
      /** OSS region(如 oss-cn-wuhan-lr),缺省 oss-cn-wuhan-lr */
      OSS_REGION: string
    }
  }
}

interface OSSConfig {
  region: string
  accessKeyId: string
  accessKeySecret: string
  bucket: string
}

/**
 * 阿里云 OSS 服务:
 * 配置支持实例化时外部传入(new OSSService({...}) 或 setConfig({...}));
 * 未传字段回退 process.env(OSS_REGION / OSS_ACCESS_KEY_ID / OSS_ACCESS_KEY_SECRET / OSS_BUCKET)。
 */
export class OSSService {
  client: alioss | undefined
  private config: OSSConfig

  constructor(config?: Partial<OSSConfig>) {
    this.config = {
      region: config?.region ?? process.env["OSS_REGION"] ?? "oss-cn-wuhan-lr",
      accessKeyId:
        config?.accessKeyId ?? process.env["OSS_ACCESS_KEY_ID"] ?? "",
      accessKeySecret:
        config?.accessKeySecret ?? process.env["OSS_ACCESS_KEY_SECRET"] ?? "",
      bucket: config?.bucket ?? process.env["OSS_BUCKET"] ?? ""
    }
  }

  /** 惰性初始化:首次创建 Client,重复调用幂等(配置变化需重启进程);参数未传回退 env */
  setConfig(config?: Partial<OSSConfig>) {
    if (!this.client) {
      this.config = {
        region: config?.region ?? this.config.region,
        accessKeyId: config?.accessKeyId ?? this.config.accessKeyId,
        accessKeySecret: config?.accessKeySecret ?? this.config.accessKeySecret,
        bucket: config?.bucket ?? this.config.bucket
      }
      this.client = new alioss({
        region: this.config.region,
        accessKeyId: this.config.accessKeyId,
        accessKeySecret: this.config.accessKeySecret,
        bucket: this.config.bucket
      })
    }
    return this
  }

  /** 确保 client 已初始化(未显式 setConfig 时按 env 惰性初始化) */
  private ensureClient(): alioss | undefined {
    this.setConfig()
    return this.client
  }

  async upload(targetPath: string, filepath: string, overwrite = false) {
    const headers: Record<string, string> = {
      "x-oss-storage-class": "Standard"
    }
    // 默认禁止覆盖；overwrite=true 用于固定 key 覆盖写（如合同 PDF contract/{id}.pdf，零孤儿）
    if (!overwrite) headers["x-oss-forbid-overwrite"] = "true"
    await this.ensureClient()?.put(targetPath, filepath, { headers })
  }
  async uploadStream(
    targetPath: string,
    stream: NodeJS.ReadableStream,
    overwrite = false
  ) {
    const headers: Record<string, string> = {
      "x-oss-storage-class": "Standard"
    }
    // 默认禁止覆盖；overwrite=true 用于固定 key 覆盖写（与 upload 一致）
    if (!overwrite) headers["x-oss-forbid-overwrite"] = "true"
    // @types/ali-oss 误把 PutStreamOptions 的 timeout/mime/meta/callback 标为必填（实际全可选），定向断言绕过
    return this.ensureClient()?.putStream(targetPath, stream, {
      headers
    } as alioss.PutStreamOptions)
  }
}
export const AliyunOSSService = new OSSService()
