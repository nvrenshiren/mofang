import { FastifyInstance } from "fastify"
import helmet from "@fastify/helmet"

/**
 * 安全响应头(helmet):API + 静态资源服务,不渲染 HTML,故关 CSP;
 * 静态图片要被 app/weapp 跨源加载,CORP 必须放开为 cross-origin,否则会被浏览器拦。
 */
export function registerSecurityHeaders(app: FastifyInstance) {
  return app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
}
