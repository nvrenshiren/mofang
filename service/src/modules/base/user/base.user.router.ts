import { RouterItem } from "../../../interfaces/router.interface"
import appUserController from "./base.user.controller"

const prefix = "/user"
const tag = "APP用户"
const routes: RouterItem[] = [
  {
    tag,
    name: "用户信息",
    path: "/info",
    method: "GET",
    isAuth: "info",
    action: appUserController.info
  },
  {
    tag,
    name: "用户菜单",
    path: "/menu",
    method: "GET",
    isAuth: "info",
    action: appUserController.menu
  },
  {
    tag,
    name: "用户操作权限",
    path: "/action",
    method: "GET",
    isAuth: "info",
    action: appUserController.action
  }
]

export default routes.map(m => ({ ...m, path: `${prefix}${m.path}` }))
