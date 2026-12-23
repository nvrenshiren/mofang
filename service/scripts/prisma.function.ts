import { execSync } from "child_process"
import path from "path"
import { fileURLToPath } from "url"
import os from "os"
import inquirer from "inquirer"
import chalk from "chalk"
import fs from "fs"
import {
  getAppEnvironment,
  getServiceEnvironmentFile,
  getServiceEnvironmentDirectory,
  loadServiceEnvironment,
  normalizeAppEnvironment,
  readServiceEnvironment
} from "../env-selector"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootPath = path.resolve(__dirname, "..")
const isWindows = os.platform() === "win32"

/**
 * 加载指定环境的环境变量
 * @param env 环境名称: local | dev | prod (production 为兼容别名)
 * @param silent 是否静默模式（不打印信息）
 * @param targetEnv 目标环境变量对象，默认为 process.env
 */
function loadEnv(
  env: string = "local",
  silent: boolean = false,
  targetEnv: NodeJS.ProcessEnv = process.env
) {
  const appEnv = normalizeAppEnvironment(env)
  const envDirectory = getServiceEnvironmentDirectory(rootPath)
  const envFile = getServiceEnvironmentFile(envDirectory, appEnv)
  if (!fs.existsSync(envFile)) {
    console.error(chalk.red(`❌ 无法加载环境变量文件: ${envFile}`))
    process.exit(1)
  }

  const parsed = readServiceEnvironment(envDirectory, appEnv)
  targetEnv.APP_ENV = appEnv

  if (targetEnv === process.env) {
    loadServiceEnvironment(envDirectory, appEnv)
  } else {
    Object.assign(targetEnv, parsed)
  }

  if (!silent) {
    console.log(chalk.green(`✅ 已加载环境变量: ${env}`))
  }
  return parsed
}

/**
 * 预览环境变量信息（不实际加载到 process.env）
 */
function previewEnv(env: string): { dbUrl: string } {
  const appEnv = normalizeAppEnvironment(env)
  const envFile = getServiceEnvironmentFile(
    getServiceEnvironmentDirectory(rootPath),
    appEnv
  )
  if (!fs.existsSync(envFile)) {
    return { dbUrl: "无法加载环境变量" }
  }

  const parsed = readServiceEnvironment(
    getServiceEnvironmentDirectory(rootPath),
    appEnv
  )
  const value = process.env.DATABASE_URL ?? parsed.DATABASE_URL
  if (!value) return { dbUrl: "未设置" }
  if (!URL.canParse(value)) return { dbUrl: "连接地址格式无效" }
  const url = new URL(value)
  const dbUrl = url.host + url.pathname
  return { dbUrl }
}

/**
 * 获取数据库 URL（用于显示，不加载到 process.env）
 */
function getDatabaseUrl(env: string): string {
  return previewEnv(env).dbUrl
}

/**
 * 获取数据库连接信息（加载环境变量并解析）
 */
function getDatabaseInfo(env: string): {
  host: string
  port: number
  user: string
  password: string
  database: string
} {
  // 加载环境变量以获取数据库连接信息
  loadEnv(env, true) // 静默加载
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    throw new Error("未找到 DATABASE_URL 环境变量")
  }

  const dbInfo = parseDatabaseUrl(databaseUrl)
  if (!dbInfo) {
    throw new Error("无法解析数据库连接字符串")
  }

  return dbInfo
}

/**
 * 解析数据库连接字符串
 */
function parseDatabaseUrl(databaseUrl: string): {
  host: string
  port: number
  user: string
  password: string
  database: string
} | null {
  try {
    // 解析 postgresql://user:password@host:port/database
    const url = new URL(databaseUrl)
    return {
      host: url.hostname,
      port: parseInt(url.port) || 5432,
      user: url.username,
      password: url.password,
      database: decodeURIComponent(url.pathname.slice(1)) // 移除开头的 /
    }
  } catch {
    return null
  }
}

/**
 * 执行 Prisma 命令
 * @param command Prisma 命令
 * @param env 环境名称
 */
function runPrismaCommand(command: string, env: string = "dev") {
  // 加载环境变量
  loadEnv(env)

  // 设置 PATH 环境变量，确保能找到本地的 node_modules/.bin
  const nodeBinPath = path.join(rootPath, "node_modules", ".bin")
  const currentPath = process.env.PATH || process.env.Path || ""
  const pathSeparator = isWindows ? ";" : ":"
  const newPath = `${nodeBinPath}${pathSeparator}${currentPath}`
  process.env.PATH = newPath
  if (isWindows) {
    process.env.Path = newPath
  }

  // 显示开始执行
  console.log(chalk.bold("\n🚀 开始执行命令\n"))

  try {
    // 处理多个命令（支持 && 和 & 分隔符）
    const commands = command.split(/\s*&&\s*|\s*&\s*/).filter(cmd => cmd.trim())

    // 统一执行逻辑
    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i].trim()

      if (commands.length > 1) {
        console.log(
          chalk.yellow(
            `[${i + 1}/${commands.length}] 执行: ${chalk.bold(cmd)}\n`
          )
        )
      }

      execSync(cmd, {
        stdio: "inherit",
        cwd: rootPath,
        env: process.env,
        shell: isWindows ? "cmd.exe" : undefined
      })
    }
    console.log(chalk.green("\n✅ 命令执行成功"))
  } catch (error) {
    console.error(chalk.red("\n❌ 命令执行失败"))
    if (error instanceof Error) {
      console.error(chalk.red(error.message))
    }
    process.exit(1)
  }
}

/**
 * 获取 prisma 命令前缀（延迟执行，避免模块加载时检查文件系统）
 */
function getPrismaCommandPrefix(): string {
  const prismaBinPath = path.join(rootPath, "node_modules", ".bin")
  const prismaBin = isWindows
    ? path.join(prismaBinPath, "prisma.cmd")
    : path.join(prismaBinPath, "prisma")

  // 检查本地 prisma 是否存在
  if (fs.existsSync(prismaBin) || (isWindows && fs.existsSync(prismaBin))) {
    // 使用本地 prisma
    return "prisma"
  }

  // 如果本地不存在，使用 npx
  return "npx --yes prisma"
}

/**
 * 获取 prisma 命令
 */
function getPrismaCommand(subCommand: string): string {
  return `${getPrismaCommandPrefix()} ${subCommand}`
}

/**
 * 数据库功能选项配置（使用函数延迟生成命令）
 */
const dbCommandsConfig = [
  {
    name: "校验 Prisma schema (validate)",
    value: "validate",
    getCommand: () => getPrismaCommand("validate"),
    description: "仅校验模型定义"
  },
  {
    name: "🔄 数据库迁移开发 (migrate dev)",
    value: "migrate-dev",
    getCommand: () =>
      getPrismaCommand("migrate dev") + " && " + getPrismaCommand("generate"),
    description: "创建新的迁移并应用到开发数据库"
  },
  {
    name: "📤 推送数据库架构 (db push)",
    value: "push",
    getCommand: () => getPrismaCommand("db push"),
    description: "将 Prisma schema 推送到数据库，不创建迁移文件"
  },
  {
    name: "📥 拉取数据库架构 (db pull)",
    value: "pull",
    getCommand: () => getPrismaCommand("db pull"),
    description: "从现有数据库拉取架构并更新 Prisma schema"
  },
  {
    name: "🚀 部署迁移 (migrate deploy)",
    value: "deploy",
    getCommand: () => getPrismaCommand("migrate deploy"),
    description: "在生产环境应用待处理的迁移"
  },
  {
    name: "🔄 重置数据库 (migrate reset)",
    value: "reset",
    getCommand: () => getPrismaCommand("migrate reset --force"),
    description: "重置数据库并运行所有迁移"
  },
  {
    name: "🔄 重置并填充种子 (reset + seed)",
    value: "reset-seed",
    getCommand: () =>
      `${getPrismaCommand("migrate reset --force")} && ${getPrismaCommand("db seed")}`,
    description: "重置数据库、运行迁移并填充种子数据"
  },
  {
    name: "⚙️ 生成 Prisma Client (generate)",
    value: "generate",
    getCommand: () => getPrismaCommand("generate"),
    description: "根据 Prisma schema 生成 Prisma Client"
  },
  {
    name: "🎨 打开 Prisma Studio (studio)",
    value: "studio",
    getCommand: () => getPrismaCommand("studio"),
    description: "打开可视化数据库管理工具"
  },
  {
    name: "📊 查看迁移状态 (migrate status)",
    value: "status",
    getCommand: () => getPrismaCommand("migrate status"),
    description: "查看数据库迁移状态"
  },
  {
    name: "💾 备份数据库",
    value: "__backup__",
    getCommand: () => "",
    description: "备份数据库并保存为 SQL 文件"
  },
  {
    name: "📥 还原数据库",
    value: "__restore__",
    getCommand: () => "",
    description: "从 SQL 文件还原数据库"
  },
  {
    name: "✏️ 自定义命令",
    value: "__custom__",
    getCommand: () => "",
    description: "输入自定义 Prisma 命令"
  }
]

/**
 * 环境选项配置
 */
const envOptions = [
  {
    name: "🟢 开发环境",
    value: "dev",
    description: "service/env/dev.env"
  },
  {
    name: "🔵 本地环境",
    value: "local",
    description: "service/env/local.env"
  },
  {
    name: "🔴 生产环境",
    value: "prod",
    description: "service/env/prod.env"
  }
]

/**
 * 交互式选择环境
 */
async function selectEnvironment(): Promise<string> {
  const args = process.argv.slice(2)

  // 显式指定的环境无效时立即停止，不能切换到进程配置里的其他数据库。
  if (args.length > 0) return normalizeAppEnvironment(args[0])

  // 如果有环境变量，使用环境变量
  if (process.env.APP_ENV) {
    return getAppEnvironment(process.env, "local")
  }

  // 否则使用交互式选择
  const { env } = await inquirer.prompt([
    {
      type: "list",
      name: "env",
      message: "请选择环境:",
      choices: envOptions.map(opt => ({
        name: `${opt.name} - ${opt.description}`,
        value: opt.value
      })),
      default: "local"
    }
  ])

  return env
}

/**
 * 备份数据库
 */
async function backupDatabase(env: string): Promise<string> {
  // 获取数据库连接信息
  const dbInfo = getDatabaseInfo(env)

  // 询问备份文件路径
  const { filePath } = await inquirer.prompt([
    {
      type: "input",
      name: "filePath",
      message: "请输入备份文件路径:",
      default: "backup.sql",
      validate: (input: string) => {
        if (!input.trim()) {
          return "文件路径不能为空"
        }
        // 检查目录是否存在
        const fullPath = path.isAbsolute(input)
          ? input
          : path.join(rootPath, input)
        const dir = path.dirname(fullPath)
        if (!fs.existsSync(dir)) {
          // 尝试创建目录
          try {
            fs.mkdirSync(dir, { recursive: true })
          } catch {
            return `无法创建目录: ${dir}`
          }
        }
        return true
      }
    }
  ])

  const backupPath = path.isAbsolute(filePath)
    ? filePath
    : path.join(rootPath, filePath)

  // 构建 pg_dump 命令
  // 使用环境变量 PGPASSWORD 来传递密码，避免在命令行中显示
  process.env.PGPASSWORD = dbInfo.password
  const pgDumpCmd = `pg_dump -h ${dbInfo.host} -p ${dbInfo.port} -U ${dbInfo.user} -d ${dbInfo.database} -F p -f "${backupPath}"`

  console.log(chalk.cyan(`\n📦 备份信息:`))
  console.log(
    chalk.cyan(`   数据库: ${dbInfo.host}:${dbInfo.port}/${dbInfo.database}`)
  )
  console.log(chalk.cyan(`   备份文件: ${backupPath}\n`))

  return pgDumpCmd
}

/**
 * 还原数据库
 */
async function restoreDatabase(env: string): Promise<string> {
  // 获取数据库连接信息
  const dbInfo = getDatabaseInfo(env)

  // 询问还原文件路径
  const { filePath } = await inquirer.prompt([
    {
      type: "input",
      name: "filePath",
      message: "请输入要还原的 SQL 文件路径:",
      default: "backup.sql",
      validate: (input: string) => {
        if (!input.trim()) {
          return "文件路径不能为空"
        }
        const restorePath = path.isAbsolute(input)
          ? input
          : path.join(rootPath, input)
        if (!fs.existsSync(restorePath)) {
          return `文件不存在: ${restorePath}`
        }
        return true
      }
    }
  ])

  const restorePath = path.isAbsolute(filePath)
    ? filePath
    : path.join(rootPath, filePath)

  console.log(chalk.yellow(`\n⚠️  警告: 此操作将覆盖目标数据库的所有数据！`))
  console.log(chalk.cyan(`\n📥 还原信息:`))
  console.log(
    chalk.cyan(
      `   目标数据库: ${dbInfo.host}:${dbInfo.port}/${dbInfo.database}`
    )
  )
  console.log(chalk.cyan(`   还原文件: ${restorePath}\n`))

  // 询问是否先清理数据库（避免对象已存在错误）
  const { cleanFirst } = await inquirer.prompt([
    {
      type: "confirm",
      name: "cleanFirst",
      message: "是否先清理数据库? (推荐，避免对象已存在错误)",
      default: true
    }
  ])

  // 确认还原
  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: "确认还原数据库? (此操作不可逆)",
      default: false
    }
  ])

  if (!confirm) {
    // 使用退出而不是抛出错误，更友好
    console.log(chalk.yellow("\n❌ 已取消还原操作"))
    process.exit(0)
  }

  // 使用环境变量 PGPASSWORD 来传递密码，避免在命令行中显示
  process.env.PGPASSWORD = dbInfo.password

  // 如果需要先清理，构建清理+还原命令
  if (cleanFirst) {
    // 先清理数据库：删除 public schema 并重新创建
    const cleanCmd = `psql -h ${dbInfo.host} -p ${dbInfo.port} -U ${dbInfo.user} -d ${dbInfo.database} -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO ${dbInfo.user}; GRANT ALL ON SCHEMA public TO public;"`
    const restoreCmd = `psql -h ${dbInfo.host} -p ${dbInfo.port} -U ${dbInfo.user} -d ${dbInfo.database} -f "${restorePath}"`
    return `${cleanCmd} && ${restoreCmd}`
  }

  // 直接还原（可能会有对象已存在的错误）
  const psqlCmd = `psql -h ${dbInfo.host} -p ${dbInfo.port} -U ${dbInfo.user} -d ${dbInfo.database} -f "${restorePath}"`

  return psqlCmd
}

/**
 * 交互式选择数据库功能
 * @returns { command: string, skipConfirm: boolean } 命令和是否跳过确认
 */
async function selectDbCommand(
  env: string
): Promise<{ command: string; skipConfirm: boolean }> {
  const args = process.argv.slice(2)

  // 如果命令行提供了命令，直接使用
  if (args.length >= 2) {
    const cmdName = args[1]
    const foundCmd = dbCommandsConfig.find(cmd => cmd.value === cmdName)
    if (foundCmd && !foundCmd.value.startsWith("__")) {
      return { command: foundCmd.getCommand(), skipConfirm: false }
    }
    // 如果是自定义命令，返回原始命令
    return { command: args.slice(1).join(" "), skipConfirm: false }
  }

  // 使用交互式选择
  const { command } = await inquirer.prompt([
    {
      type: "rawlist",
      name: "command",
      message: "请选择数据库功能:",
      choices: dbCommandsConfig.map(cmd => ({
        name: `${cmd.name} - ${cmd.description}`,
        value: cmd.value
      })),
      pageSize: 12
    }
  ])

  // 处理特殊命令（备份和还原已经在内部确认，跳过主函数的确认）
  if (command === "__backup__") {
    const backupCmd = await backupDatabase(env)
    return { command: backupCmd, skipConfirm: true }
  }

  if (command === "__restore__") {
    const restoreCmd = await restoreDatabase(env)
    return { command: restoreCmd, skipConfirm: true }
  }

  // 如果是自定义命令，需要用户输入
  if (command === "__custom__") {
    const { customCommand } = await inquirer.prompt([
      {
        type: "input",
        name: "customCommand",
        message: "请输入自定义 Prisma 命令:",
        validate: (input: string) => {
          if (!input.trim()) {
            return "命令不能为空"
          }
          if (!input.includes("prisma")) {
            return "命令必须包含 'prisma'"
          }
          return true
        }
      }
    ])
    return { command: customCommand.trim(), skipConfirm: false }
  }

  // 返回对应的命令
  const selectedCmd = dbCommandsConfig.find(cmd => cmd.value === command)
  return { command: selectedCmd?.getCommand() || command, skipConfirm: false }
}

/**
 * 确认执行
 */
async function confirmExecution(
  env: string,
  command: string
): Promise<boolean> {
  // 预览环境变量信息（不实际加载到 process.env）
  const dbUrl = getDatabaseUrl(env)

  console.log("\n" + chalk.bold("📋 执行信息:"))
  console.log(chalk.cyan(`   环境: ${chalk.bold(env)}`))
  console.log(chalk.cyan(`   命令: ${chalk.bold(command)}`))
  console.log(chalk.cyan(`   数据库: ${chalk.bold(dbUrl)}`))
  console.log()

  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: "确认执行?",
      default: true
    }
  ])

  return confirm
}

/**
 * 主函数 - 交互式界面
 */
async function main() {
  try {
    const args = process.argv.slice(2)
    const actions = dbCommandsConfig.filter(item => !item.value.startsWith("__"))
    const usage = "pnpm db [local|dev|prod] [" + actions.map(item => item.value).join("|") + "] [--dry-run]"
    if (args.includes("--help") || args.includes("-h")) {
      console.log(usage)
      return
    }
    if (args.includes("--dry-run")) {
      const values = args.filter(arg => arg !== "--dry-run")
      const action = actions.find(item => item.value === values[1])
      if (!values[0] || values.length !== 2 || !action) throw new Error(usage)
      const target = normalizeAppEnvironment(values[0])
      console.log("用户中心", target, action.getCommand(), getDatabaseUrl(target))
      return
    }
    if (args.length === 2 && ["validate", "generate", "status"].includes(args[1])) {
      const target = normalizeAppEnvironment(args[0])
      const action = actions.find(item => item.value === args[1])!
      console.log("用户中心", target, action.value, getDatabaseUrl(target))
      runPrismaCommand(action.getCommand(), target)
      return
    }
    if (args.length < 2 && !process.stdin.isTTY) throw new Error(usage)

    console.log(chalk.bold.blue("\n🚀 Prisma 数据库管理工具\n"))

    // 第一步：选择环境
    const env = await selectEnvironment()
    console.log(chalk.green(`\n✅ 已选择环境: ${chalk.bold(env)}\n`))

    // 第二步：选择数据库功能（传入环境参数，用于备份/还原）
    const { command, skipConfirm } = await selectDbCommand(env)
    console.log(chalk.green(`\n✅ 已选择功能: ${chalk.bold(command)}\n`))

    // 第三步：确认执行（备份和还原已在内部确认，跳过此步骤）
    if (!skipConfirm) {
      const confirmed = await confirmExecution(env, command)

      if (!confirmed) {
        console.log(chalk.yellow("\n❌ 已取消执行"))
        process.exit(0)
      }
    }

    // 执行命令
    runPrismaCommand(command, env)
  } catch (error) {
    if (error && typeof error === "object" && "isTtyError" in error) {
      console.error(chalk.red("\n❌ 交互式界面不支持当前环境"))
      console.log(chalk.yellow("\n💡 提示: 可以使用命令行参数方式:"))
      console.log(chalk.gray("   tsx scripts/prisma.function.ts [环境] [命令]"))
      console.log(
        chalk.gray(
          '   示例: tsx scripts/prisma.function.ts dev "prisma migrate dev"'
        )
      )
    } else {
      console.error(chalk.red("\n❌ 发生错误:"), error)
    }
    process.exit(1)
  }
}

// 如果直接运行此文件，执行主函数
if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.includes("prisma.function")
) {
  main()
}

// 导出函数供其他脚本使用
export { runPrismaCommand, loadEnv }
