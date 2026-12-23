import { MutableRefObject, Ref, RefCallback, useMemo } from "react"

function setRef<T>(ref: MutableRefObject<T | null> | ((instance: T | null) => void) | null | undefined, value: T | null): void {
  if (typeof ref === "function") {
    ref(value)
  } else if (ref) {
    ref.current = value
  }
}
export function useForkRef<Instance>(...refs: Array<Ref<Instance> | undefined>): RefCallback<Instance> | null {
  return useMemo(() => {
    if (refs.every(ref => ref == null)) {
      return null
    }

    return instance => {
      refs.forEach(ref => {
        setRef(ref, instance)
      })
    }
  }, refs)
}
