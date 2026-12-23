import { RouterItem } from "../../../interfaces/router.interface"
import { uuidDelParams, uuidParams } from "../../../schema"
import adminMenuController from "./admin.menu.controller"
import {
  adminMenuAddParams,
  adminMenuEditParams,
  adminMenuListParams
} from "./admin.menu.params"

const prefix = "/menu"
const tag = "菜单"
const routes: RouterItem[] = [
  {
    tag,
    name: "添加",
    path: "/add",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: adminMenuAddParams,
    action: adminMenuController.add
  },
  {
    tag,
    name: "删除",
    path: "/del",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: uuidDelParams,
    action: adminMenuController.del
  },
  {
    tag,
    name: "修改",
    path: "/edit",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: adminMenuEditParams,
    action: adminMenuController.edit
  },
  {
    tag,
    name: "列表",
    path: "/list",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: adminMenuListParams,
    action: adminMenuController.list
  },
  {
    tag,
    name: "查询",
    path: "/item",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: uuidParams,
    action: adminMenuController.item
  }
]

export default routes.map(m => ({ ...m, path: `${prefix}${m.path}` }))
