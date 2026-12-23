declare global {
  namespace eventList {
    interface data {
      lang_change: string
    }
  }
  namespace localStorageData {
    interface data {
      locale: string
    }
  }
}

export {}
