import { existsSync, readFileSync, readdirSync } from "fs"
import { join, resolve } from "path"
import { defineConfig } from "vitest/config"

/**
 * 测试专用配置 —— 故意不复用 vite.config.ts。
 *
 * vite.config 为打包 dist/server.js 设了 `ssr.noExternal: true`(把所有依赖一起 bundle),
 * 但这会让 vitest 也用 Vite SSR 转换 winston 等 CJS 包,破坏 default import 的 interop
 * (`winston.addColors is not a function`)。测试只需把 @whzhuke/* 工作区源码转译,
 * 其余 node_modules 交给 Node 原生加载即可。
 *
 * 用法:`pnpm --filter service test`。测试文件统一放 tests/ 目录(不跟随源码文件夹),以 .test.ts / .spec.ts 结尾。
 */

const Key = "whzhuke"
const packagesPath = join(process.cwd(), "../packages")

function packageAliases() {
  const result: Record<string, string> = {}
  if (!existsSync(packagesPath)) return result
  for (const m of readdirSync(packagesPath)) {
    const pkgJson = resolve(packagesPath, `${m}/package.json`)
    if (!existsSync(pkgJson)) continue
    const { typings, main, module } = JSON.parse(
      readFileSync(pkgJson).toString()
    )
    let entry = "src/index.ts"
    if (typings && existsSync(resolve(packagesPath, m, typings)))
      entry = typings
    if (main && existsSync(resolve(packagesPath, m, main))) entry = main
    if (module && existsSync(resolve(packagesPath, m, module))) entry = module
    result[`@${Key}/${m}`] = resolve(packagesPath, m, entry)
  }
  return result
}

export default defineConfig({
  resolve: {
    alias: [
      // 跨工作区 Web 会话测试统一 Axios 实例，避免 pnpm peer 变体绕过假件。
      {
        find: "axios",
        replacement: resolve(process.cwd(), "node_modules/axios/index.js")
      },
      ...Object.entries(packageAliases()).map(([find, replacement]) => ({
        find,
        replacement
      })),
      // @service/* 指向 service 包 prisma 源码(别名 = 包名 + 模块路径)
      {
        find: /^@service\/enum$/,
        replacement: resolve(process.cwd(), "prisma", "sql.enum.ts")
      }
    ]
  },
  test: {
    globals: false,
    environment: "node",
    include: ["tests/**/*.{test,spec}.ts"],
    passWithNoTests: false
  }
})
