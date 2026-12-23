import { builtinModules } from "module"

import { existsSync, readFileSync, readdirSync } from "fs"
import { join, relative, resolve } from "path"
import { defineConfig } from "vite"

const Key = "whzhuke"
const appPath = process.cwd()
const root = join(appPath, "../")
const packagesPath = join(root, "./packages")
const prismaPath = join(appPath, "./prisma")
const copyPath: any[] = []

function getPackageS() {
  const result: Record<string, string> = {}
  const list = readdirSync(packagesPath)
  list.forEach(m => {
    const packageConfig = resolve(packagesPath, `${m}/package.json`)
    if (existsSync(packageConfig)) {
      const { typings, main, module } = JSON.parse(
        readFileSync(resolve(packagesPath, `${m}/package.json`)).toString()
      )
      let entry = "src/index.ts"
      if (!!typings && existsSync(resolve(packagesPath, m, typings))) {
        entry = typings
      }
      if (main && existsSync(resolve(packagesPath, m, main))) {
        entry = main
      }
      if (module && existsSync(resolve(packagesPath, m, module))) {
        entry = module
      }

      result[`@${Key}/${m}`] = resolve(packagesPath, m, entry)
      result[`@${Key}/${m}/`] = resolve(packagesPath, `${m}/`)
      const publicPath = resolve(packagesPath, `${m}/public`)
      if (existsSync(publicPath)) {
        const relativePath = relative(appPath, publicPath)
        copyPath.push({
          from: relativePath,
          to: `./${m}`
        })
      }
    }
  })
  return result
}

export default defineConfig({
  ssr: {
    noExternal: true
  },
  build: {
    target: "esnext",
    outDir: "dist",
    ssr: "src/server.ts",
    rollupOptions: {
      external: (id: string) => {
        if (id.startsWith(".") || id.startsWith("/") || /^[A-Za-z]:/.test(id))
          return false
        if (id.startsWith("@whzhuke/")) return false
        if (id.startsWith("@prisma/")) return false
        if (id === "@service/enum") return false
        return true
      },
      output: {
        entryFileNames: "server.js"
      }
    },
    minify: true,
    sourcemap: false,
    emptyOutDir: true
  },
  resolve: {
    alias: [
      ...Object.entries(getPackageS()).map(([find, replacement]) => ({
        find,
        replacement
      })),
      // @service/* 指向 service 包 prisma 源码(别名 = 包名 + 模块路径)
      {
        find: /^@service\/enum$/,
        replacement: resolve(prismaPath, "sql.enum.ts")
      }
    ],
    preserveSymlinks: false
  }
})
