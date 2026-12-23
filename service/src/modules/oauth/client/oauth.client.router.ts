import { RouterItem } from "../../../interfaces/router.interface"
import oauthClientController from "./oauth.client.controller"
import { oauthClientCallbackParams, oauthClientLoginParams } from "./oauth.client.params"

const prefix = "/client"
const tag = "远程登录"
const routes: RouterItem[] = [
  {
    tag,
    name: "远程模式配置",
    path: "/config",
    method: "GET",
    action: oauthClientController.config
  },
  {
    tag,
    name: "远程登录发起",
    path: "/login",
    method: "GET",
    params: oauthClientLoginParams,
    action: oauthClientController.login
  },
  {
    tag,
    name: "远程登录回调",
    path: "/callback",
    method: "GET",
    params: oauthClientCallbackParams,
    action: oauthClientController.callback
  },
  {
    tag,
    name: "退出登录",
    path: "/logout",
    method: "POST",
    action: oauthClientController.logout
  }
]

export default routes.map(m => ({ ...m, path: `${prefix}${m.path}` }))
