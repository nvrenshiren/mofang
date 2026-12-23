import { exceptionCommon } from "@whzhuke/common"
import { Context } from "../../../interfaces/context.interface"

import prismaService from "../../../services/prisma.service"
import menuService from "../../../services/menu.service"
import { ServiceCode } from "@whzhuke/interface"

export default new (class {
  add = async (ctx: Context) => {
    const params = ctx.params as ServiceApi.Admin.Menu.ADD.Params
    const { title, type, parentId, icon, link, sort } = params
    const menu = await menuService.model.findFirst({
      where: { title, type, parentId }
    })
    if (!!menu) {
      exceptionCommon.throwBiz(ServiceCode.已存在, "菜单已存在")
    }
    const { id: mid } = await menuService.model.create({
      data: {
        title,
        type,
        parentId,
        icon,
        link,
        sort
      }
    })
    return mid
  }
  edit = async (ctx: Context) => {
    const params = ctx.params as ServiceApi.Admin.Menu.EDIT.Params
    const { id, ...data } = params
    // 父级不得指向当前菜单或其后代，否则菜单树无法正常显示。
    const visited = new Set([id])
    let parent = data.parentId
    while (parent) {
      if (visited.has(parent)) exceptionCommon.throwBiz(ServiceCode.参数错误, "不能循环引用菜单")
      visited.add(parent)
      const row = await menuService.model.findUnique({ where: { id: parent } })
      if (!row) exceptionCommon.throwBiz(ServiceCode.不存在, "上级菜单不存在")
      parent = row.parentId
    }
    await menuService.model.update({ data, where: { id } })
    return true
  }
  del = async (ctx: Context) => {
    const params = ctx.params as ServiceApi.Admin.Menu.Delete.Params
    const { ids } = params
    await prismaService.transaction(async tx => {
      const child = await tx.menu.findFirst({
        where: { parentId: { in: ids }, id: { notIn: ids } }
      })
      if (child) exceptionCommon.throwBiz(ServiceCode.禁止操作, "请先移除子菜单")
      await tx.rule_Config.deleteMany({ where: { type: "MENU", data: { in: ids } } })
      await tx.menu.deleteMany({ where: { id: { in: ids } } })
    })
    return true
  }
  list = async (ctx: Context) => {
    const params = ctx.params as ServiceApi.Admin.Menu.LIST.Params
    const { take, skip, title, type } = params
    const total = await menuService.model.count({
      where: {
        title: {
          contains: title
        },
        type
      }
    })
    const rows = await menuService.model.findMany({
      take,
      skip,
      where: {
        title: {
          contains: title
        },
        type
      }
    })
    return { rows, count: rows.length, total }
  }
  item = async (ctx: Context) => {
    const params = ctx.params as ServiceApi.Admin.Menu.ITEM.Params
    const { id } = params
    const item = await menuService.model.findFirst({
      where: {
        id
      }
    })
    return item
  }
})()
