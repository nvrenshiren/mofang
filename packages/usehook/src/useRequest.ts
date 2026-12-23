import { useEffect, useRef, useState } from "react"
import equal from "fast-deep-equal"
export type PromiseFunc<T = any> = (...args: any) => Promise<T>
export const buildTask = <T extends PromiseFunc>(Proto: T, ...params: Array<Parameters<T>>) => {
  return Promise.all<ReturnType<T>>(
    params.map(item => {
      return Proto.apply(null, item)
    })
  )
}
export const useRequest = <T extends PromiseFunc>(Proto: T, ...params: Array<Parameters<T>>) => {
  const [data, setData] = useState<Awaited<ReturnType<T> | undefined>[]>([])
  const prevParams = useRef<Array<Parameters<T>>>([])
  useEffect(() => {
    if (!equal(prevParams.current, params)) {
      buildTask(Proto, ...params)
        .then(setData)
        .finally(() => {
          prevParams.current = params
        })
    }
    prevParams.current = params
  }, [params])
  return data
}
