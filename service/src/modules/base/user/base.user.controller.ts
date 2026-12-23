import { Context } from "../../../interfaces/context.interface"
import { PermissionType, RuleEnum } from "@service/enum"
import { routeMetas } from "../../../routes/route.table"
import menuService from "../../../services/menu.service"
import ruleConfigService from "../../../services/ruleConfig.service"
import { canAccessAdmin } from "../../../common/utils/accountPolicy.util"

export default new (class {
  info = async (ctx: Context) => {
    const { user, rule } = ctx
    return { ...user!, rule: rule!, adminAllowed: await canAccessAdmin(rule) }
  }

  menu = async (ctx: Context) => {
    const { rule } = ctx
    if (rule === RuleEnum.超级管理员) {
      return await menuService.model.findMany({
        orderBy: { sort: "desc" }
      })
    } else {
      const items = await ruleConfigService.model.findMany({
        where: { rule, type: PermissionType.菜单 }
      })
      const result = await menuService.model.findMany({
        where: {
          id: { in: items.map(item => item.data) }
        },
        orderBy: { sort: "desc" }
      })
      return result
    }
  }

  /**
   * 用户操作权限(权限体系)
   */
  action = async (ctx: Context) => {
    const { rule } = ctx
    if (rule === RuleEnum.超级管理员) {
      return routeMetas.map(item => ({
        name: item.name,
        path: item.path,
        tag: item.tag
      }))
    } else {
      const items = await ruleConfigService.model.findMany({
        where: { rule, type: PermissionType.操作 }
      })
      const result = routeMetas.filter(n =>
        items.map(n => n.data).includes(n.path)
      )
      return result.map(item => ({ name: item.name, path: item.path }))
    }
  }
})()
