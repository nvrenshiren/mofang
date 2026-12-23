import { useCallback, useEffect, useRef, useState } from "react"

export const useTime = (cb?: (now: number) => void) => {
  const timeRef = useRef<NodeJS.Timeout | null>(null)
  const [wait, setWait] = useState(0)
  const stopTime = useCallback(() => {
    if (timeRef.current) {
      clearInterval(timeRef.current)
      timeRef.current = null
    }
  }, [])
  const timeFunc = useCallback(() => {
    setWait(e => {
      if (e) {
        return --e
      } else {
        stopTime()
        return 0
      }
    })
  }, [])
  const startTime = useCallback((time: number) => {
    stopTime()
    setWait(time)
    timeRef.current = setInterval(timeFunc, 1000)
  }, [])
  const resetTime = useCallback((time: number) => {
    setWait(time)
  }, [])
  useEffect(() => {
    if (timeRef.current && typeof cb === "function") {
      cb(wait)
    }
  }, [wait, cb])
  useEffect(() => {
    return stopTime
  }, [])
  return {
    now: wait,
    startTime,
    stopTime,
    resetTime
  }
}
