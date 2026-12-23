import qiniu from "qiniu"

declare global {
  namespace EnvData {
    interface Data {
      QINIU_BUCKET: string
      QINIU_ACCESSKEY: string
      QINIU_SECRETKEY: string
    }
  }
}
interface QiniuConfig {
  bucket: string
  accessKey: string
  secretKey: string
}

/**
 * 七牛 OSS 服务:
 * 配置支持实例化时外部传入(new OSSService({...}) 或 setConfig({...}));
 * 未传字段回退 process.env(QINIU_BUCKET / QINIU_ACCESSKEY / QINIU_SECRETKEY)。
 */
export class OSSService {
  putPolicy!: qiniu.rs.PutPolicy
  mac!: qiniu.auth.digest.Mac
  config!: qiniu.conf.Config
  uploadToken!: string
  formUploader!: qiniu.form_up.FormUploader
  putExtra!: qiniu.form_up.PutExtra
  private qiniuConfig: QiniuConfig

  constructor(config?: Partial<QiniuConfig>) {
    this.qiniuConfig = {
      bucket: config?.bucket ?? process.env["QINIU_BUCKET"] ?? "",
      accessKey: config?.accessKey ?? process.env["QINIU_ACCESSKEY"] ?? "",
      secretKey: config?.secretKey ?? process.env["QINIU_SECRETKEY"] ?? ""
    }
  }

  /** 惰性初始化:首次创建上传器,重复调用幂等(配置变化需重启进程);参数未传回退 env */
  setConfig(config?: Partial<QiniuConfig>) {
    if (!this.putPolicy) {
      this.qiniuConfig = {
        bucket: config?.bucket ?? this.qiniuConfig.bucket,
        accessKey: config?.accessKey ?? this.qiniuConfig.accessKey,
        secretKey: config?.secretKey ?? this.qiniuConfig.secretKey
      }
      this.putPolicy = new qiniu.rs.PutPolicy({
        scope: this.qiniuConfig.bucket
      })
      this.mac = new qiniu.auth.digest.Mac(
        this.qiniuConfig.accessKey,
        this.qiniuConfig.secretKey
      )
      this.uploadToken = this.putPolicy.uploadToken(this.mac)
      this.config = new qiniu.conf.Config({
        useHttpsDomain: !0,
        useCdnDomain: !0,
        zone: qiniu.zone.Zone_z0
      })
      this.formUploader = new qiniu.form_up.FormUploader(this.config)
      this.putExtra = new qiniu.form_up.PutExtra()
    }
    return this
  }
  upload = (targetPath: string, filepath: string) => {
    this.setConfig()
    return new Promise<string>((resolve, reject) => {
      this.formUploader.putFile(
        this.uploadToken,
        targetPath,
        filepath,
        this.putExtra,
        (e, respBody, respInfo) => {
          if (e) {
            reject(e)
          } else {
            resolve(targetPath)
          }
        }
      )
    })
  }
  // stream 直传:把可读流直接 putStream 到七牛,无需先落临时盘
  uploadStream = (targetPath: string, stream: NodeJS.ReadableStream) => {
    this.setConfig()
    return new Promise<string>((resolve, reject) => {
      this.formUploader.putStream(
        this.uploadToken,
        targetPath,
        stream,
        this.putExtra,
        (e, respBody, respInfo) => {
          if (e) {
            reject(e)
          } else {
            resolve(targetPath)
          }
        }
      )
    })
  }
}
export const QiniuOSSService = new OSSService()
