import {
  z,
  ZodObject as Zobject,
  ZodRecord as Zrecord,
  core,
  ZodError as Zoderror,
  treeifyError as treeifyerror
} from "zod/v4"
z.config(z.locales.zhCN())
export type getParamsType<T extends core.$ZodType> = z.infer<T>
export type ZodObject = Zobject
export type ZodRecord = Zrecord
export const ZodError = Zoderror
export const treeifyError = treeifyerror
export const zod = z
export * from "./public"
