export function toString(o: any): string {
  return Object.prototype.toString.call(o)
}

/**
 * 是否字符串
 *
 * @param o
 * @returns
 */
export function isString(o: any): boolean {
  return toString(o).slice(8, -1) === 'String'
}
