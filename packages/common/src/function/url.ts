export const getUrlParams = (key: string) => {
  return new URL(location.href).searchParams.get(key)
}

export const removeQueryParam = (paramName: string) => {
  const url = new URL(location.href)
  const searchParams = url.searchParams
  searchParams.delete(paramName)
  url.search = searchParams.toString()
  return url.toString()
}
