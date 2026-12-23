/**
 * 一唯数组转树结构
 * @param data 需要转换的数组
 * @param key  集合的唯一字段名
 * @param Pkey 集合依赖的字段名
 */
export const doTree = <T>(data: (T & { children?: T[] })[], key: keyof T, Pkey: keyof T) => {
  const map = new Map<T[keyof T], T & { children?: T[] }>()
  const root: (T & { children?: T[] })[] = []
  data.forEach(item => {
    map.set(item[key], item)
  })
  data.forEach(item => {
    const parent = map.get(item[Pkey])
    if (parent) {
      parent.children = parent.children || []
      parent.children.push(item)
    } else {
      root.push(item)
    }
  })

  return root
}
