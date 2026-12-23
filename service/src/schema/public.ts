import { z } from "zod/v4"

export const pageParams = z.object({
  take: z.int().min(0).max(9999),
  skip: z.int().min(0)
})
/** GET 查询只接受十进制非负整数字符串，转换后沿用分页边界。 */
export const queryPageParams = z.object({
  take: z.string().regex(/^\d+$/).transform(Number).pipe(pageParams.shape.take),
  skip: z.string().regex(/^\d+$/).transform(Number).pipe(pageParams.shape.skip)
})
export const uuidParams = z.object({
  id: z.uuid()
})
export const cuidParams = z.object({
  id: z.cuid()
})
export const idParams = z.object({
  id: z.int()
})
export const uuidDelParams = z.object({
  ids: z.array(z.uuid())
})
export const idDelParams = z.object({
  ids: z.array(z.int())
})
export const cuidDelParams = z.object({
  ids: z.array(z.cuid())
})
