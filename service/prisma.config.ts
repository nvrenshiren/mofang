import { defineConfig } from "prisma/config"
import { join } from "path"
import {
  getAppEnvironment,
  getServiceEnvironmentDirectory,
  loadServiceEnvironment
} from "./env-selector"

// 自包含:不 import src/**(部署产物会裁掉 src),/srv/service 里也能直接跑 prisma 命令。
// APP_ENV 选择服务环境；未指定时与运行时统一默认 local。
const appEnv = getAppEnvironment(process.env, "local")
process.env.APP_ENV = appEnv
const envDirectory = getServiceEnvironmentDirectory(__dirname)
const parsed = loadServiceEnvironment(envDirectory, appEnv)

export default defineConfig({
  experimental: {
    externalTables: !0
  },
  // 多文件 schema:prisma/schema/ 按域拆分(main=generator/datasource,其余为业务域)
  schema: join(__dirname, "prisma", "schema"),
  datasource: {
    url: process.env.DATABASE_URL || parsed.DATABASE_URL || ""
  },
  migrations: {
    path: join(__dirname, "prisma", "migrations"),
    seed: `tsx prisma/seed.ts`
  }
})
