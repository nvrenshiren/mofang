export function getItem<T extends keyof localStorageData.data>(key: T, normal?: localStorageData.data[T]): localStorageData.data[T] | null | undefined {
  const value = localStorage.getItem(key)
  if (value === undefined || value === null) {
    return normal || null
  }
  if (value !== undefined && value !== null) {
    try {
      const data = JSON.parse(value) as localStorageData.data[T]
      return data
    } catch (error) {
      console.error("存储格式错误----" + key)
      localStorage.removeItem(key)
      return null
    }
  }
}
