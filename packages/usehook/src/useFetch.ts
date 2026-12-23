import { suspend, preload, clear } from "suspend-react"
import { PromiseFunc } from "./useRequest"

const loadingFn = <T extends PromiseFunc>() => {
  return (Proto: T, ...params: Array<string>) => {
    return Promise.all<ReturnType<T>>(
      params.map(item => {
        return Proto.apply(null, JSON.parse(item))
      })
    )
  }
}

export const useFetch = <T extends PromiseFunc>(Proto: T, ...params: Array<Parameters<T>>) => {
  const results = suspend(loadingFn<T>(), [Proto, ...params.map(m => JSON.stringify(m))])
  return results
}

useFetch.preload = <T extends PromiseFunc>(Proto: T, ...params: Array<Parameters<T>>) => {
  return preload(loadingFn(), [Proto, ...params.map(m => JSON.stringify(m))])
}

useFetch.clear = <T extends PromiseFunc>(Proto: T, ...params: Array<Parameters<T>>) => {
  return clear([Proto, ...params.map(m => JSON.stringify(m))])
}
