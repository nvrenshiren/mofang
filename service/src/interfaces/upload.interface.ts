import type { Readable } from "stream"

/**
 * 上传文件形态(stream 直传,不落临时盘):parseMultipart 把文件可读流交给 systemService,
 * 由其 pipe 到目标(本地 / 阿里云 / 七牛 putStream)。大小上限由 multipart 的 fileSize 在流层面拦截。
 */
export interface UploadedFile {
  originalFilename: string | null
  mimetype: string | null
  /** 文件内容可读流(单次消费) */
  stream: Readable
}
