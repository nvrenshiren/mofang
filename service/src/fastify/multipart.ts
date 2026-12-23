import { FastifyInstance } from "fastify"
import multipart from "@fastify/multipart"
import envUtil from "../common/utils/env.util"

/**
 * multipart 上传插件:**不开** attachFieldsToBody —— 由 router.ts 的 parseMultipart
 * 用 req.parts() 把文件可读流直接交给 systemService 直传目标(不落临时盘)。
 * throwFileSizeLimit:超限时在消费流时直接抛错,替代原先落盘后再校验 size 的做法。
 */
export function registerMultipart(app: FastifyInstance) {
  return app.register(multipart, {
    throwFileSizeLimit: true,
    limits: {
      fileSize: envUtil.getNumber("MAX_FILE_SIZE", 10) * 1024 * 1024
    }
  })
}
