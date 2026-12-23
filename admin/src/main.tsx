import PageLoading from "@/components/utils/PageLoading"
import { generateRouteConfig } from "@whzhuke/components"
import { App, ConfigProvider, message } from "antd"
import zhCN from "antd/locale/zh_CN"
import { ServiceCode, type BaseRes } from "@whzhuke/interface"
import React from "react"
import ReactDOM from "react-dom/client"
import { createBrowserRouter, RouterProvider } from "react-router-dom"
import "virtual:uno.css"

// 登录与业务请求均使用固定环境的服务地址。
const url = new URL(location.href)
if (url.searchParams.has("api")) {
  url.searchParams.delete("api")
  history.replaceState(null, "", url)
}
window.interceptorsRequest = config => {
  config.withCredentials = true
  return config
}
window.interceptorsResponse = response => {
  const result = response.data as BaseRes<unknown>
  if (result.code !== ServiceCode.成功 && result.code !== ServiceCode.未登录) {
    const id = response.headers["x-request-id"]
    message.error([result.message || "操作失败", id && `请求编号 ${id}`].filter(Boolean).join(" · "))
    throw new Error(result.message)
  }
  if (result.code === ServiceCode.未登录 && !response.config.url?.endsWith("/base/user/info"))
    location.assign("/")
  return response
}

const build = generateRouteConfig({
  pages: import.meta.glob([`./pages/**/*.{ts,tsx}`]),
  loading: PageLoading
})
const router = createBrowserRouter(build)
ReactDOM.createRoot(document.getElementById("root")!).render(
  <ConfigProvider locale={zhCN}>
    <App>
      <RouterProvider router={router} />
    </App>
  </ConfigProvider>
)
