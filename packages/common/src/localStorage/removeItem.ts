export function removeItem(key: keyof localStorageData.data) {
  localStorage.removeItem(key)
}
