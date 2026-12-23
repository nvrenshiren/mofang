import { useEffect, useState } from "react"
import { Button } from "./shadcn/button"
import { ServiceCode, type BaseRes } from "@whzhuke/interface"
import authService from "../services/auth.service"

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
  const id = response.headers["x-request-id"]
  if (result.code !== ServiceCode.成功 && result.code !== ServiceCode.未登录 && id)
    result.message = `${result.message || "操作失败"} · 请求编号 ${id}`
  return response
}

export default function Account() {
  const [user, setUser] = useState<ServiceApi.Base.User.INFO.Res["data"]>()
  const [error, setError] = useState("")
  const [checking, setChecking] = useState(true)
  useEffect(() => {
    authService.info().then(result => {
      if (result.code === ServiceCode.成功) setUser(result.data)
      else if (result.code !== ServiceCode.未登录) setError(result.message || "无法读取登录状态")
    }).catch(() => setError("服务暂不可用")).finally(() => setChecking(false))
  }, [])
  async function login() {
    try {
      const result = await authService.login()
      if (!result.data?.redirectTo) return setError(result.message || "无法连接用户中心，请重试")
      location.assign(result.data.redirectTo)
    } catch {
      setError("无法连接用户中心，请重试")
    }
  }
  async function logout() {
    const result = await authService.logout()
    if (result.code === ServiceCode.成功) setUser(undefined)
    else setError(result.message || "退出失败，请重试")
  }
  return (
    <section aria-label="逐科账号" className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4 text-sm">
      {error && <p role="alert">{error}</p>}
      {checking ? "正在检查登录状态…" : user ? (
        <>
          <p>{user.nickname || "已登录"}</p>
          {user.adminAllowed && <p><a href={ADMIN_WEB_URL}>管理后台</a></p>}
          <Button variant="outline" onClick={logout}>退出登录</Button>
        </>
      ) : <Button variant="outline" onClick={login}>使用逐科账号登录</Button>}
    </section>
  )
}
