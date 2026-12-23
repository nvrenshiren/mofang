import { isComputedProp, toJS } from "mobx"
import { Store } from "../store"

const getComputeds = (store: Store) => {
  const computeds: Record<string, any> = {}

  Object.getOwnPropertyNames(store).forEach(prop => {
    if (isComputedProp(store, prop)) {
      try {
        computeds[prop] = JSON.parse(JSON.stringify(store[prop]))
      } catch (e) {
        computeds[prop] = "*Exception*"
      }
    }
  })

  return computeds
}

export const toJsWithComputeds = (store: any) => {
  return { ...toJS(store), ...getComputeds(store) }
}
