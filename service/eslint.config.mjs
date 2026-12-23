import js from "@eslint/js"
import tseslint from "typescript-eslint"

/**
 * 宽松起步的 lint 基线:recommended(非 type-checked,tsc --noEmit 另行把守类型)。
 * 原则:error 只留真 footgun;历史噪音规则降 warn 或关闭(allowlist 式收敛,后续逐步升级)。
 */
export default tseslint.config(
  {
    ignores: ["dist/**", "prisma/generated/**", "static/**", "node_modules/**"]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts", "**/*.mts", "**/*.mjs"],
    rules: {
      // tsc 已管未使用变量的严格场景;这里降 warn 并放行 _ 前缀
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }
      ],
      // 存量代码大量 as any / any 出参,先观察不阻断
      "@typescript-eslint/no-explicit-any": "warn",
      // Zod/Prisma 场景常见的空接口与命名空间合并,放行
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-namespace": "off",
      // !0 / !!x 是本仓惯用法
      "no-extra-boolean-cast": "off",
      // 存量 9 处 try{...}catch{throw} 死包装:先警告不阻断,清理完毕后升回 error
      "no-useless-catch": "warn"
    }
  }
)
