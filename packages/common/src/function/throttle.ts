//节流函数
export function throttle(func: Function, wait: number = 166) {
  let previous = 0
  return function (...args: any[]) {
    const now = Date.now()
    if (previous > 0) {
      if (now - previous > wait) {
        func(...args)
        previous = now
      }
    } else {
      previous = now
    }
  }
}
