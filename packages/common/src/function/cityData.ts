import type { CityData } from "@whzhuke/interface"

/** 省、市、区 code 的层级路径；不把任意文字或街道编码当作 PCA code。 */
export const areaToArray = (area: number | string) => {
  const code = String(area)
  if (!/^\d{2}(?:\d{2}){0,2}$/.test(code)) return []
  return Array.from({ length: code.length / 2 }, (_, i) =>
    code.slice(0, (i + 1) * 2)
  )
}

/** 按父子关系解析 code，找不到完整路径时返回空，不跨省市匹配。 */
export const getCityPath = (
  data: CityData[],
  code?: string | null
): CityData[] => {
  const codes = areaToArray(code ?? "")
  const path: CityData[] = []
  let options = data
  for (const value of codes) {
    const node = options.find(item => item.code === value)
    if (!node) return []
    path.push(node)
    options = node.children ?? []
  }
  return path
}

export const formatCity = (data: CityData[], code?: string | null) =>
  getCityPath(data, code)
    .map(item => item.name)
    .join(" / ")
