import { PrismaClient } from "../../prisma/generated/client"
import envUtil from "../common/utils/env.util"
import { PrismaPg } from "@prisma/adapter-pg"
declare global {
  namespace EnvData {
    interface Data {
      DATABASE_URL: string
    }
  }
}
export default new (class extends PrismaClient {
  constructor() {
    super({
      log: ["info", "error", "warn"],
      errorFormat: envUtil.development ? "pretty" : "minimal",
      transactionOptions: { maxWait: 2000, timeout: 5000 },
      adapter: new PrismaPg({ connectionString: envUtil.get("DATABASE_URL") })
    })
  }
  async connect() {
    await this.$connect()
  }
  async disconnect() {
    await this.$disconnect()
  }
  get transaction() {
    return this.$transaction
  }
})()

export class PrismaClientDev extends PrismaClient {
  constructor(file: string) {
    super({
      log: ["info", "error", "warn"],
      errorFormat: "pretty",
      transactionOptions: { maxWait: 2000, timeout: 5000 },
      adapter: new PrismaPg({ connectionString: file })
    })
  }
  async connect() {
    await this.$connect()
  }
  async disconnect() {
    await this.$disconnect()
  }
}
