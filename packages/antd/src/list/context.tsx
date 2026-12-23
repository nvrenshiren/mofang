import React, { PropsWithChildren } from "react"

import { ListStore } from "./store"

export const StoreContext = React.createContext<ListStore>({} as ListStore)
export const StoreContextProvider = (
  props: PropsWithChildren & { store?: ListStore }
) => {
  const { children, store } = props
  return (
    <StoreContext.Provider value={store || new ListStore()}>
      {children}
    </StoreContext.Provider>
  )
}
