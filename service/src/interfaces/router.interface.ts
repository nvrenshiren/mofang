import { Method } from "axios"
import { Context } from "./context.interface"
import { ZodObject, ZodRecord } from "../schema"
import { BaseRes } from "@whzhuke/interface"

/**
 * Prisma Decimal 的结构特征(对齐 @prisma/client 的 DecimalJsLike:d/e/s/toFixed)——经 HTTP/JSON 序列化后实际就是 number。
 *
 * ⚠️ 刻意**不** `import "@prisma/client/runtime/client"`:该子路径只在 service/node_modules 存在,
 * admin tsconfig(include 了 service 的 `*.params.ts`)编译时解析不到,会让 Decimal 退化成 `any`,
 * 进而 `SerializeDecimal<T> = T extends any ? number` 把**所有** ServiceApi.*.Res 误塌成 number
 * (admin 全线 `.rows/.url` 报错)。改用结构类型后 admin/service 解析一致;d/e/s/toFixed 是 decimal.js
 * 实例独有,真实 Decimal 能 extends 它(已验证)、普通 Res 字段不会误匹配。
 */
type Decimal = { d: number[]; e: number; s: number; toFixed(): string }

/**
 * 递归把控制器返回里的 Prisma `Decimal` 映射成 `number`。
 * 否则 Prisma 的 Decimal 类型会经 ServiceApi.*.Res 泄漏到三端前端，
 * 前端把 price 当 number/ReactNode 用时全线 TS 报错。
 * 注：Date 暂保持原样（前端现有代码按 Date 处理，改 string 会引入新错）。
 */
type SerializeDecimal<T> = T extends Decimal
  ? number
  : T extends Date
    ? T
    : T extends (infer U)[]
      ? SerializeDecimal<U>[]
      : T extends object
        ? { [K in keyof T]: SerializeDecimal<T[K]> }
        : T

export interface RouterItem {
  tag: string
  name: string
  /** API 文档补充说明；实际权限由守卫和业务 Service 执行。 */
  description?: string
  path: string
  method: Method
  params?: ZodObject | ZodRecord
  /** 登录门禁:true = 须已登录;"info" = 额外查库把完整用户挂到 ctx.user */
  isAuth?: boolean | "info"
  action: (ctx: Context) => unknown
  isSSE?: boolean //SSE协议
  isAlone?: boolean //不用data包装,直接返回
  isPermission?: boolean //是否需要操作权限
  isUpload?: boolean //文件上传(multipart):走流式解析,不挂原生 JSON-schema 校验
}
export type ServiceReturn<T extends (...args: never[]) => unknown> = BaseRes<
  SerializeDecimal<Awaited<ReturnType<T>>>
>
