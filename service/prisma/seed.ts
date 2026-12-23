import { PrismaClient } from "./generated/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { MenuType, PermissionType, RuleEnum } from "./sql.enum"
import envUtil from "../src/common/utils/env.util"

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: envUtil.get("DATABASE_URL") })
})

async function main() {
  await prisma.$transaction(async tx => {
    // 只初始化空库，不覆盖后台已编辑的菜单和授权。
    if (await tx.menu.count()) return
    const systemMenu = await tx.menu.create({
      data: {
        title: "系统", type: MenuType.路由, parentId: "",
        icon: "AppstoreOutlined", sort: 0
      }
    })
    await tx.menu.createMany({
      data: [
        { title: "菜单管理", link: "/home/system/menu", sort: 3 },
        { title: "权限管理", link: "/home/user/permission", sort: 2 },
        { title: "角色管理", link: "/home/user/manager", sort: 1 }
      ].map(item => ({ ...item, type: MenuType.路由, parentId: systemMenu.id }))
    })
    const allMenu = await tx.menu.findMany()
    await tx.rule_Config.createMany({
      data: allMenu.map(item => ({
        rule: RuleEnum.管理员, type: PermissionType.菜单, data: item.id
      }))
    })
  })
}
main().finally(() => prisma.$disconnect())
