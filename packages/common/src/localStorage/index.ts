declare global {
  export namespace localStorageData {
    interface data {}
  }
}

export * from "./getItem"
export * from "./setItem"
export * from "./removeItem"
export * from "./clearItem"
