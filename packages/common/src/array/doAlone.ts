/**
 * 树结构转一唯数组
 * @param data      需要转换的数组
 * @param childKey  树节点key
 */
export const doAlone = <T extends object & { [field in P]: T[] }, P extends keyof T>(data: T[], childKey: P): Omit<T, P>[] => {
  return data
    .map(m => {
      const child = m[childKey]
      const alone = JSON.parse(JSON.stringify(m))
      delete alone[childKey]
      return !!child && !!child["length"] ? doAlone(child, childKey).concat(alone) : alone
    })
    .flat(Infinity)
}
