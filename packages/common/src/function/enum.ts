export const Enum2Array = (
  source: any,
  transforms?: ((n: number, s: string) => any) | number[],
  filter?: number[]
): Array<{ value: number; label: string; [key: string]: any }> => {
  let filterVal: number[] = typeof transforms === "object" ? transforms : filter || []
  let returnCB = typeof transforms === "function" ? transforms : (value: number, label: string) => ({ value, label })
  const valList = Object.values(source)
  if (!valList.some(v => typeof v === "number")) {
    throw "源数据不符合枚举标准"
  }
  return valList
    .filter(v => typeof v === "number" && !filterVal.includes(v))
    .map((value: any) => {
      return returnCB(value, source[value])
    })
}
