import { Prisma } from "../../prisma/generated/client"
import prismaService from "./prisma.service"
import baseService from "./base.service"

export default new (class extends baseService<Prisma.UserDelegate> {
  constructor() {
    super(prismaService.user)
  }

  /** 单用户(不含密码哈希) */
  async itemNoPass(where: Prisma.UserWhereUniqueInput) {
    return this.model.findFirst({
      where,
      select: {
        id: !0,
        nickname: true,
        avatar: true,
        rule: true,
        ctime: true
      }
    })
  }
})()
