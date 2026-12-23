import type { Context } from "./context.interface"
import type { UploadedFile } from "./upload.interface"
import type { Rule } from "../../prisma/generated/client"

/**
 * Fastify 适配层共享类型声明。
 * (运行逻辑在 fastify/router.ts、fastify/identity.ts、fastify/guards.ts、fastify/access-log.ts;
 * 此处只放类型/模块增强。)
 */

/** parseMultipart 解析结果:文本字段进 body,文件可读流进 files(不落临时盘,下游直传) */
export interface ParsedMultipart {
  body: Record<string, unknown>
  files: Record<string, UploadedFile>
}

declare module "fastify" {
  interface FastifyRequest {
    /** 本次请求构造的项目 Context,供 onResponse 访问日志钩子回读(body 等) */
    appCtx?: Context
    businessCode?: number
    errorCategory?: string
    // —— 身份字段:identity hook 验签后挂载;user 由 authGuard(loadInfo) 查库挂载 ——
    userId?: string
    rule?: Rule
    locked?: boolean
    user?: Context["user"]
  }
  /** 路由 config:registerRouters 写入,permissionGuard 读取 */
  interface FastifyContextConfig {
    /** 无 api 前缀的原始路由 path(ruleConfig.data 存的就是它) */
    rawPath?: string
  }
}
