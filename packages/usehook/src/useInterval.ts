import { useEffect, useRef } from "react"

export function useInterval(callback: () => void | Promise<void>, delay: number | null) {
  const savedCallback = useRef<() => void | Promise<void> | null>(null)
  // 保存新回调
  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  // 建立 interval
  useEffect(() => {
    function tick() {
      savedCallback.current?.()
    }
    if (delay !== null) {
      const id = setInterval(tick, delay)
      return () => clearInterval(id)
    }
  }, [delay])
}
