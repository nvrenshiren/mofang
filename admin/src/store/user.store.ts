import { makeLoggable, makeAutoObservable } from "@whzhuke/mobx"

import { arrayCommon } from "@whzhuke/common"
type AdminSessionUser = NonNullable<ServiceApi.Base.User.INFO.Res["data"]>

export class UserStore {
  constructor() {
    makeAutoObservable(this)
    makeLoggable(this)
  }
  user: AdminSessionUser | undefined = undefined
  setUser(data: AdminSessionUser) {
    this.user = data
  }
  menu: ServiceApi.Base.User.MENU.Res["data"] = []
  setMenu(data: UserStore["menu"]) {
    this.menu = data
  }

  get MenuTreeNode() {
    if (!this.menu) return []
    // doTree 会向节点写入 children，使用副本以免反复读取时污染原始菜单。
    const tree = arrayCommon.doTree(
      this.menu.map(item => ({ ...item })),
      "id",
      "parentId"
    )
    const renderMenu = (list: typeof tree) => {
      return list
        .slice()
        .sort((prev, next) => next.sort - prev.sort)
        .map(item => {
          return {
            ...item,
            children: item.children?.length
              ? renderMenu(item.children)
              : undefined
          }
        })
    }
    return renderMenu(tree) as typeof tree
  }
}
