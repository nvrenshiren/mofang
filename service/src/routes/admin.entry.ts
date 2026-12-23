import adminUserRouter from "../modules/admin/user/admin.user.router"
import adminMenuRouter from "../modules/admin/menu/admin.menu.router"
import adminRulesRouter from "../modules/admin/rules/admin.rules.router"

const prefix = "/admin"
const tag = "管理后台"
export default [
  ...adminUserRouter,
  ...adminRulesRouter,
  ...adminMenuRouter,
].map(m => ({
  ...m,
  path: `${prefix}${m.path}`,
  tag: `${tag}/${m.tag}`
}))
