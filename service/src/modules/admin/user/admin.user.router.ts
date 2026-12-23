import { RouterItem } from "../../../interfaces/router.interface"
import adminUserController from "./admin.user.controller"
import { adminUserEditParams, adminUserListParams } from "./admin.user.params"

const prefix = "/manager"
const tag = "管理员"
const routes: RouterItem[] = [
  {
    tag,
    name: "编辑",
    path: "/edit",
    method: "post",
    isAuth: true,
    isPermission: !0,
    params: adminUserEditParams,
    action: adminUserController.edit
  },
  {
    tag,
    name: "列表",
    path: "/list",
    method: "post",
    isAuth: true,
    isPermission: !0,
    params: adminUserListParams,
    action: adminUserController.list
  }
]

export default routes.map(m => ({ ...m, path: `${prefix}${m.path}` }))
