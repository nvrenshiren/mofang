export function setItem<T extends keyof localStorageData.data>(key: T, value: localStorageData.data[T]) {
  localStorage.setItem(key, JSON.stringify(value))
}
