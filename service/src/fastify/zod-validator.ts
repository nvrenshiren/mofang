import { FastifyInstance } from "fastify"
import { ZodType, prettifyError } from "zod/v4"
import { ServiceCode } from "@whzhuke/interface"
import { exceptionCommon } from "@whzhuke/common"

/**
 * Zod ↔ Fastify 校验整合(单一来源)。
 *
 * - zodValidate:纯函数,safeParse + 统一错误信封,失败一律 `exceptionCommon.Exception(ServiceCode.参数错误)`。
 *   两条校验路径共用 —— 非上传路由的原生编译器(下方) + 上传路由的手动校验(router.ts)。
 * - registerZodValidator:把 zodValidate 接进 Fastify 原生校验管线(setValidatorCompiler)。
 */

/**
 * 用 Zod schema 校验数据,失败包成 `exceptionCommon.Exception(ServiceCode.参数错误, prettifyError)`。
 * 返回判别联合而非直接抛 —— 调用方自行决定「抛」还是「返回信封」(Fastify 校验器要 {value}/{error},不能抛)。
 */
export function zodValidate(
  schema: ZodType,
  data: unknown
): { success: true; data: unknown } | { success: false; error: exceptionCommon.Exception } {
  const result = schema.safeParse(data)
  if (result.success) return { success: true, data: result.data }
  return {
    success: false,
    error: new exceptionCommon.Exception(ServiceCode.参数错误, prettifyError(result.error))
  }
}

/**
 * 原生参数校验:把项目自带的 Zod schema(挂在路由 schema.body/querystring 上)接进 Fastify 校验管线。
 * 成功取 .data 当 value(Fastify 用它替换 request.body/query,从而带上 zod 默认值/coerce);
 * 失败把 exceptionCommon.Exception 交给 setErrorHandler 统一成 {code:参数错误}。
 */
export function registerZodValidator(app: FastifyInstance) {
  app.setValidatorCompiler(({ schema }) => {
    const zodSchema = schema as ZodType
    return (data: unknown) => {
      const result = zodValidate(zodSchema, data)
      return result.success ? { value: result.data } : { error: result.error }
    }
  })
}
