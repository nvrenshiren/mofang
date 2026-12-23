#!/usr/bin/env bash
# 构建 service 部署产物
# 用法: ./scripts/build-deploy.sh [输出目录]
# 默认输出: ./out/service
#
# 在与部署目标相同的平台构建。Windows 测试产物不发布至 Linux。

set -euo pipefail

# pnpm 11 有两个 pre-script 行为会捣乱:
# 1. confirmModulesPurge: 没 TTY 时阻塞
# 2. verify-deps-before-run=install: 检测到 deps 不齐时自动重装(CI 环境下会变 --prod 装,
#    误删 devDependencies — 而 build 需要 vite/tsx 等 devDeps)
# 全部旁路。
PNPM_FLAGS=(
  --config.verify-deps-before-run=false
  --config.confirmModulesPurge=false
)

OUT="${1:-./out/service}"
workspace_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
OUT="$(realpath -m "$OUT")"
[[ "$OUT" == "$workspace_root/out/"* ]] || { echo "Output must remain below $workspace_root/out/" >&2; exit 1; }

echo "→ 清理旧产物 $OUT"
rm -rf "$OUT"
mkdir -p "$(dirname "$OUT")"

# Windows 的 Git Bash 可能找不到全局 shim，使用当前 pnpm 进程指定的 CLI。
if ! command -v pnpm >/dev/null && [[ -n "${npm_execpath:-}" ]]; then
  pnpm() { node "$npm_execpath" "$@"; }
fi

echo "→ 1/4 生成 Prisma client (必须先于 vite build,vite build 依赖 prisma/generated/client)"
pnpm "${PNPM_FLAGS[@]}" --filter service exec prisma generate

echo "→ 2/4 构建 server.js (vite build)"
pnpm "${PNPM_FLAGS[@]}" --filter service build:prod

echo "→ 3/4 pnpm deploy 产出自包含树"
# node-linker=hoisted:把依赖(含传递依赖)平铺到顶层 node_modules。
#   Vite 会把 @whzhuke/* 本地包源码内联进 dist/server.js,却把其 npm 依赖(ali-oss / qiniu 等)
#   外置成 server.js 顶层裸 import。Service 将产物实际引用的运行依赖显式声明在 service/package.json,
#   确保 workspace 的 node:* 在 isolated 布局可解析；部署仍用 hoisted 平铺依赖，兼容发布树中的传递依赖。
pnpm "${PNPM_FLAGS[@]}" --config.node-linker=hoisted deploy --filter=service --prod --legacy "$OUT"

echo "→ 4/4 检查运行文件"
test -f "$OUT/dist/server.js"
test -f "$OUT/prisma.config.ts"
test -d "$OUT/prisma/migrations"
test ! -d "$OUT/env"
echo "✓ 产物就绪: $OUT"
