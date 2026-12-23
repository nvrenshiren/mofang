import { useCallback, useEffect, useState } from "react"

export const useOrientation = () => {
  const [orientation, setOrientation] = useState(window.top!.innerWidth / window.top!.innerHeight > 1 ? "landscape" : "portrait")
  const changeOrientation = useCallback(() => {
    setOrientation(window.top!.innerWidth / window.top!.innerHeight > 1 ? "landscape" : "portrait")
  }, [])
  useEffect(() => {
    changeOrientation()
    window.top!.addEventListener("resize", changeOrientation)
    window.top!.addEventListener("orientationchange", changeOrientation)
  }, [])

  return { orientation, landscape: orientation.includes("landscape"), portrait: orientation.includes("portrait") }
}
