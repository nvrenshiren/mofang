/**
 * 阿里云 OSS 图片缩放模式
 * - lfit: 等比缩放至指定区域内最大图形（默认）
 * - mfit: 等比缩放至覆盖指定区域
 * - fill: 等比缩放覆盖后居中裁剪
 * - pad: 等比缩放后填充颜色
 * - fixed: 强制固定宽高（会变形）
 */
export type AliyunResizeMode = "lfit" | "mfit" | "fill" | "pad" | "fixed"

/**
 * 阿里云 OSS 图片缩放参数
 *
 * @example
 * // 等比例缩小50%
 * AliyunResizeImage('test.jpg', { p: 50 })
 *
 * @example
 * // 固定宽高100x100，居中裁剪（常用头像）
 * AliyunResizeImage('test.jpg', { w: 100, h: 100, m: 'fill' })
 *
 * @example
 * // 固定宽高100x100，填充红色
 * AliyunResizeImage('test.jpg', { w: 100, h: 100, m: 'pad', color: 'FF0000' })
 *
 * @example
 * // 按长边200缩放
 * AliyunResizeImage('test.jpg', { l: 200 })
 *
 * @example
 * // 放大图片（需配合 limit_0）
 * AliyunResizeImage('test.jpg', { w: 3000, limit: 0 })
 */
export interface AliyunResizeOptions {
  /** 按百分比缩放 (1-1000)，小于100为缩小，大于100为放大 */
  p?: number
  /** 目标宽度 [1, 16384] */
  w?: number
  /** 目标高度 [1, 16384] */
  h?: number
  /** 缩放模式，默认 lfit */
  m?: AliyunResizeMode
  /** 指定目标缩放图的最长边 [1, 16384] */
  l?: number
  /** 指定目标缩放图的最短边 [1, 16384] */
  s?: number
  /** pad模式下的填充颜色，RGB十六进制如 FF0000 */
  color?: string
  /** 是否限制原图缩放：1=限制（默认），0=不限制（允许放大） */
  limit?: 0 | 1
}

const RESIZE_PARAM_KEYS = ["w", "h", "m", "l", "s", "color", "limit"] as const

function validateRange(
  value: number,
  min: number,
  max: number,
  name: string
): void {
  if (value < min || value > max) {
    throw new Error(`${name} 必须在 ${min}-${max} 范围内，当前值: ${value}`)
  }
}

function validateParams(options: AliyunResizeOptions): void {
  if (options.p !== undefined) {
    if (options.p < 1 || options.p > 1000) {
      throw new Error(`p 必须在 1-1000 范围内，当前值: ${options.p}`)
    }
  }

  if (options.w !== undefined) validateRange(options.w, 1, 16384, "w")
  if (options.h !== undefined) validateRange(options.h, 1, 16384, "h")
  if (options.l !== undefined) validateRange(options.l, 1, 16384, "l")
  if (options.s !== undefined) validateRange(options.s, 1, 16384, "s")

  if (options.color && !/^[0-9A-Fa-f]{6}$/.test(options.color)) {
    throw new Error(
      `color 必须是6位RGB十六进制，如 FF0000，当前值: ${options.color}`
    )
  }
}

/**
 * 动态生成阿里云 OSS 图片处理 URL
 *
 * @param key 原始图片的key（不包含host前缀，只是路径，如"example/test.jpg"）
 * @param options 图片处理参数，见 AliyunProcessOptions
 */
export function AliyunResizeImage(
  url: string,
  options: AliyunResizeOptions = {}
): string {
  if (!url) return ""

  validateParams(options)

  const resizeParams: string[] = []

  if (options.p !== undefined) {
    resizeParams.push(`p_${options.p}`)
  }

  for (const k of RESIZE_PARAM_KEYS) {
    if (k === "m" || k === "color" || k === "limit") continue
    const value = options[k]
    if (value !== undefined) {
      resizeParams.push(`${k}_${value}`)
    }
  }

  if (options.m) resizeParams.push(`m_${options.m}`)
  if (options.color) resizeParams.push(`color_${options.color}`)
  if (options.limit !== undefined) resizeParams.push(`limit_${options.limit}`)

  if (resizeParams.length === 0) {
    return url
  }

  const processParam = `x-oss-process=image/resize,${resizeParams.join(",")}`
  return `${url}?${processParam}`
}
