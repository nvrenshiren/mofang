import {
  configure,
  IEqualsComparer,
  makeAutoObservable,
  makeObservable,
  observable,
  reaction,
  runInAction,
  toJS,
  ObservableMap
} from "mobx"
import { observer } from "mobx-react-lite"
import { createContext, useContext, useMemo } from "react"
import {
  configureLogger,
  makeLoggable as LibLog,
  useMakeLoggable
} from "../log"
configure({
  enforceActions: "never"
})
configureLogger({
  storeConsoleAccess: true
})
declare global {
  export namespace globalContext {
    interface data {}
  }
}

const makeLoggable = (storeClass: any) => {
  LibLog(storeClass, {
    filters: {
      events: {
        computeds: false,
        observables: false,
        actions: true
      }
    }
  })
}

export {
  makeAutoObservable,
  makeLoggable,
  makeObservable,
  observable,
  reaction,
  runInAction,
  toJS,
  useMakeLoggable,
  ObservableMap
}

export const rootStore = {} as globalContext.data
const context = createContext(rootStore)
const useGlobalStore = () => useContext(context)

export const useGlobalData = <T extends keyof globalContext.data>(key: T) => {
  const data = useGlobalStore()
  const read = useMemo(() => {
    if (!data[key]) console.error(`${key}上下文未初始化,检查入口!`)
    return data[key]
  }, [data])
  return read as globalContext.data[T]
}
export const useMobx = <T extends Parameters<typeof observer>[0]>(
  components: T,
  useMobx: boolean = true
) => {
  if (useMobx) {
    return observer(components)
  } else {
    return components
  }
}

export const checkReaction = <T extends any = any>(
  ...e: IEqualsComparer<T>[]
) => {
  return (a: T, b: T) => e.some(m => !m(a, b))
}
