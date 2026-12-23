//防抖函数
export function debounce(func: Function, wait = 166, first = !0) {
  let timeout: NodeJS.Timeout
  function debounced(...args: any[]) {
    const later = () => {
      func.apply(null, args)
    }
    const callNow = first && !timeout
    timeout && clearTimeout(timeout)
    timeout = setTimeout(later, wait)
    if (callNow) func.apply(null, args)
  }
  debounced.clear = () => {
    clearTimeout(timeout)
  }
  return debounced
}
