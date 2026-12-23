import { RouterItem } from "../interfaces/router.interface"
import adminEntry from "./admin.entry"
import baseEntry from "./base.entry"
import oauthEntry from "./oauth.entry"

export { apiPrefix } from "./apiPrefix"

/**
 * 三个 entry(admin/app/oauth)合并路由表 —— **未加 `/${apiVersion}` 前缀**。
 * 前缀只在 HTTP 路由层加(见 registerRouters);permission/routeMetas 用未加前缀的 path
 * 匹配 ruleConfig.data(存的是原始 path)。
 */
export function allRouters(): RouterItem[] {
  return [...adminEntry, ...baseEntry, ...oauthEntry]
}
/**
 * 路由元数据(name/path/tag/isPermission):rules/base.user 控制器枚举权限项、访问日志映射标题用。
 */
export const routeMetas = allRouters().map(
  ({ name, path, tag, isPermission }) => ({
    name,
    path,
    tag,
    isPermission
  })
)
