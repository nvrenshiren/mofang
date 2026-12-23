import { RouterItem } from "../../../interfaces/router.interface"

import adminRulesController from "./admin.rules.controller"
import { adminItemConfigList, adminItemConfigSet } from "./admin.rules.params"

const prefix = "/rules"
const tag = "角色"
const routes: RouterItem[] = [
  {
    tag,
    name: "权限列表",
    path: "/itemConfigList",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: adminItemConfigList,
    action: adminRulesController.itemConfigList
  },
  {
    tag,
    name: "设置权限",
    path: "/itemConfigSet",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    params: adminItemConfigSet,
    action: adminRulesController.itemConfigSet
  },
  {
    tag,
    name: "操作列表",
    path: "/actionList",
    method: "POST",
    isAuth: true,
    isPermission: !0,
    action: adminRulesController.actionList
  }
]

export default routes.map(m => ({ ...m, path: `${prefix}${m.path}` }))
