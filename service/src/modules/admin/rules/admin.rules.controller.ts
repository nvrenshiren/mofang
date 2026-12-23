import { RuleEnum } from "@service/enum"
import { exceptionCommon } from "@whzhuke/common"
import { ServiceCode } from "@whzhuke/interface"
import { routeMetas } from "../../../routes/route.table"
import { clearPermissionCache } from "../../../fastify/guards"
import { Context } from "../../../interfaces/context.interface"
import prismaService from "../../../services/prisma.service"
import ruleConfigService from "../../../services/ruleConfig.service"

export default new (class {
  actionList = async () => {
    return routeMetas
      .filter(n => !!n.isPermission)
      .map(item => ({
        name: item.name,
        path: item.path,
        tag: item.tag
      }))
  }
  itemConfigList = async (ctx: Context) => {
    const params = ctx.params as ServiceApi.Admin.Rules.ItemConfigList.Params
    const { rule, type } = params
    const rows = await ruleConfigService.model.findMany({
      where: {
        rule,
        type
      }
    })
    return { rows, count: rows.length }
  }
  itemConfigSet = async (ctx: Context) => {
    if (ctx.rule !== RuleEnum.超级管理员)
      exceptionCommon.throwBiz(ServiceCode.用户未授权, "仅超级管理员可分配权限")
    const params = ctx.params as ServiceApi.Admin.Rules.ItemConfigSet.Params
    const { type, data: lists = [], rule } = params
    // 全量重建:删旧 + 建新同事务,避免中途失败把该角色权限清空
    await prismaService.transaction(async tx => {
      await tx.rule_Config.deleteMany({
        where: { rule, type }
      })
      await tx.rule_Config.createMany({
        data: lists.map(data => ({ rule, type, data }))
      })
    })
    // 本实例权限缓存立即失效(其他实例等 TTL 收敛)
    clearPermissionCache()
    return true
  }
})()
