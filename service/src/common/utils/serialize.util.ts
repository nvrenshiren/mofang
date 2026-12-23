import { Prisma } from "../../../prisma/generated/client"

/**
 * 把响应数据里的 Prisma `Decimal` 递归转成 `number`（就地修改并返回同一引用）。
 *
 * 背景：默认 JSON 序列化（`JSON.stringify`）会优先调用 `Decimal`（decimal.js）的 `toJSON()`，
 * 输出**字符串**，与 `ServiceApi.*.Res`（经 `SerializeDecimal` 映射后为 number）的类型不符；
 * 前端按 number 调 `.toFixed()` 等方法会运行时报错。故在响应出口统一转换，保证类型与运行时一致。
 * （与 Web 框架无关：Koa / Fastify 发送响应体都走 JSON.stringify，行为一致。）
 *
 * 仅处理 Decimal；Date / Buffer 等保持原样，交由默认序列化。
 */
export default function serializeDecimal<T>(value: T): T {
  if (value == null) return value
  // instanceof 对裸泛型 T 不收窄(value 仍是 NonNullable<T>),故在取 toNumber 时显式断言
  if (value instanceof Prisma.Decimal) return value.toNumber() as unknown as T
  if (value instanceof Date) return value
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) return value
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      value[i] = serializeDecimal(value[i])
    }
    return value
  }
  if (typeof value === "object") {
    for (const key of Object.keys(value)) {
      value[key] = serializeDecimal(value[key])
    }
    return value
  }
  return value
}
