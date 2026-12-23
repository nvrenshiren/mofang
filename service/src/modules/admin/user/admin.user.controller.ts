import { RuleEnum } from "@service/enum"
import { exceptionCommon } from "@whzhuke/common"
import { ServiceCode } from "@whzhuke/interface"
import { Context } from "../../../interfaces/context.interface"
import userService from "../../../services/user.service"

export default new (class {
  list = async (ctx: Context) => {
    const { take, skip, nickname } = ctx.params as ServiceApi.Admin.User.LIST.Params
    const where = { nickname: { contains: nickname } }
    const total = await userService.model.count({ where })
    const rows = await userService.model.findMany({
      take, skip, where, orderBy: { ctime: "desc" },
      select: { id: true, nickname: true, rule: true, ctime: true }
    })
    return { rows, count: rows.length, total }
  }
  edit = async (ctx: Context) => {
    if (ctx.rule !== RuleEnum.超级管理员)
      exceptionCommon.throwBiz(ServiceCode.用户未授权, "仅超级管理员可修改角色")
    const { id, rule } = ctx.params as ServiceApi.Admin.User.EDIT.Params
    await userService.model.update({ where: { id }, data: { rule } })
    return true
  }
})()
