import { useState } from "react"
export const useForceUpdate = () => {
  const forceUpdate = useState(0)[1]
  return () => forceUpdate(x => x + 1)
}
