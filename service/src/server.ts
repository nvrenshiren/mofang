import { validateServiceEnvironment } from "../env-selector"
import closeWithGrace from "close-with-grace"
import envUtil from "./common/utils/env.util"
import loggerUtil from "./common/utils/logger.util"
import prismaService from "./services/prisma.service"
import { connectRedis, closeRedis } from "./common/utils/redis.util"
import { buildFastifyApp } from "./fastify/app.fastify"

declare global {
  namespace EnvData {
    interface Data {
      HOST: string
      PORT: number
      START_SERVER: string
      NODE_ENV: string
    }
  }
}

// 兜底:未捕获异常记日志后退出交给 pm2 拉起;未处理 rejection 记日志观察(不中断服务)
process.on("unhandledRejection", reason => {
  loggerUtil.error(`unhandledRejection: ${reason instanceof Error ? reason.name : "unknown"}`)
})
process.on("uncaughtException", err => {
  loggerUtil.error(`uncaughtException: ${err.name}`)
  process.exit(1)
})

/** 进程入口(Fastify):buildFastifyApp 挂载全部 entry + 全局层 + 静态资源。 */
const START_SERVER = envUtil.get("START_SERVER", "Fastify")
const PORT = envUtil.getNumber("PORT", 8410)
const HOST = envUtil.get("HOST", "127.0.0.1")

async function run() {
  let stage = "configuration"
  try {
    validateServiceEnvironment(process.env)
    stage = "database"
    await prismaService.connect()
    stage = "redis"
    await connectRedis()
    stage = "fastify"
    const app = await buildFastifyApp()
    stage = "listen"
    await app.listen({ port: PORT, host: HOST })
    loggerUtil.info(`${START_SERVER}-Fastify 服务启动, 端口: ${PORT}`)
    // pm2 cluster + wait_ready 模式下主动告知就绪;裸跑时 process.send 为 undefined,无影响
    if (process.send) process.send("ready")

    // 优雅退出:收到 SIGTERM/SIGINT 时先 drain in-flight 请求,再断开 prisma/redis
    closeWithGrace({ delay: 10000 }, async ({ signal, err }) => {
      if (err) {
        loggerUtil.error(`优雅退出异常: ${err.message}`)
      } else {
        loggerUtil.info(`收到 ${signal},开始优雅退出...`)
      }
      await app.close()
      await prismaService.disconnect()
      await closeRedis()
    })
  } catch (e) {
    const error = e as NodeJS.ErrnoException
    const detail = stage === "configuration" ? error.message : (error.code ?? error.name)
    loggerUtil.error(`启动失败 ${stage} ${detail}`)
    process.exit(1)
  }
}

run()
