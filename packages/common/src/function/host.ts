const defaultAppEnvironment = () =>
  typeof APP_ENV === "undefined" ? "local" : APP_ENV

export const requestHost = (key: HOSTKey, env: string = defaultAppEnvironment()) => {
  return process.env.NODE_ENV === "production" ? getHost(key, env) : "/" + key
}

let hostConfig: ProxyConfigType | undefined = getHostConfig()
// 顶层副作用收进函数内 + typeof 守卫:避免 Node 环境(service vitest/脚本)import 命名空间时
// 因 HOST_ENV(vite define 编译期注入)未定义直接崩;globalThis 三端通用(浏览器/Node/小程序)
function getHostConfig(): ProxyConfigType | undefined {
  if (typeof HOST_ENV === "undefined") return undefined
  const cfg =
    typeof HOST_ENV === "string" ? JSON.parse(HOST_ENV) : HOST_ENV
  ;(globalThis as any).ProxyConfig = cfg
  return cfg
}
export const setHost = (data: ProxyConfigType) => {
  hostConfig = data
}
//获取HOST
export const getHost = (key: HOSTKey, env: string = defaultAppEnvironment()) => {
  const checkUrl = new URL(location.href)
  let newUrl: string = ""
  if (checkUrl.searchParams.has(key)) {
    newUrl = checkUrl.searchParams.get(key)!.toString()
  }

  return newUrl || hostConfig?.[key]?.[env || "test"] || ""
}
//返回处理后的URL
export const replaceHost = (
  url: string,
  key: HOSTKey,
  env: string = defaultAppEnvironment()
) => {
  if (!url) return ""
  const urls = url.split("?")
  const [realUrl, urlParams] = urls
  const filePath = realUrl.includes("http")
    ? new URL(realUrl).pathname
    : realUrl.startsWith("//")
      ? new URL("http:" + realUrl).pathname
      : realUrl.startsWith("/")
        ? realUrl
        : `/${realUrl}`
  const host = getHost(key, env)

  return host + filePath + (!!urlParams ? "?" + urlParams : "")
}
export const thumb = (url: string, key: HOSTKey, width: number = 0, height: number = 0) => {
  const newUrl = new URL(replaceHost(url, key))
  const compre = `?height=${height}&width=${width}&x-image-process=image/resize,w_${width}`
  return newUrl.toString() + compre
}
