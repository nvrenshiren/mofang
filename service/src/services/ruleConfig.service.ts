import { Prisma } from "../../prisma/generated/client"
import prismaService from "./prisma.service"
import baseService from "./base.service"

export default new (class extends baseService<Prisma.Rule_ConfigDelegate> {
  constructor() {
    super(prismaService.rule_Config)
  }
})()
