# Cubelab 开发约定

[项目入口](../../README.md) · [工作约定](../../AGENTS.md)

## 模块与依赖方向

按逐科通用基版 `v1.0.0` 建立。产品的视觉、数据和业务契约来自原分支 `9531601`。`packages/` 以基版为准。新增业务包时先核对目录名和 `package.json` 的 `name`。如有重名，保留基版原文件，按具体功能命名业务包，不附加项目名或迁移标记，更新引用、工作区和锁文件。公共包不依赖业务页面。路由和页面调用服务，组件只接收数据和回调。沿用产品已有的主题、表单、弹窗、列表和无障碍行为。

`web/src` 保留原来的练习、魔方模型、WebGL 渲染、手势、挑战和本地持久化。设计文件位于 `web/design-system`。练习数据只留在当前浏览器，不以登录状态重新分区。Pages 和聚合预览使用 `WEB_ACCOUNT=false`，不加载账号模块，无需 API。聚合预览使用 `web/dist/`。GitHub Pages 通过 `pnpm build:pages` 单独生成 `out/pages/`，构建与验收见 [GitHub Actions 与 Pages](../../README.md#github-actions-与-pages)。

完整模式将各端示例复制为本机配置，设置 `WEB_ACCOUNT=true`，在逐科用户中心登记 `http://127.0.0.1:8410/v1/oauth/client/callback`。Web 4179，后台 5411，服务 8410。账号入口位于「设置」。服务连接专用 PostgreSQL 和 Redis，按基版保留菜单、权限、角色与操作规则。开发经版本前缀请求，preview 和生产通过 `functionCommon.requestHost` 直连。`API_VERSION`、客户端凭据、站点和回调需与所选环境一致。

先运行 `pnpm db:generate` 和 `pnpm check:env local`。仅在确认目标为专用库后运行 `pnpm db:deploy`，全新空库另运行 `pnpm --filter service exec prisma db seed` 初始化系统菜单。原有浏览器记录与后台数据库无关。执行 `pnpm typecheck`、`pnpm test`、`pnpm test:e2e`。使用专用本机账号和独立环境执行 `pnpm test:auth`，变量见[授权回归](../../tests/authorization.test.mjs)。

## 环境和交付

从根目录执行 `pnpm install --frozen-lockfile`。`pnpm start:local`、`pnpm start`、`pnpm start:prod` 分别选择 local、dev、prod 配置。`pnpm build:local`、`pnpm build:dev`、`pnpm build:prod` 生成各端产物。`pnpm build` 等同 dev 构建。首次运行与数据库操作前核对实际目标。前端使用本端 `.env.<环境>`，进程变量优先，只注入公开值。构建切换环境后重新生成静态资源。

服务配置由 `service/env/<环境>.env` 或运行进程注入，凭据不进入前端或交付包。`pnpm deploy:service` 在目标平台生成 `out/service`，只打包，不迁移或发布。切换部署时统一核对制品、环境配置与登记回调。数据库迁移和回退单独在副本验证。按请求编号查日志，排查时不要复制含授权码的回调参数或会话凭据。

## 地址和版本

`APP_ENV` 选择 `local`、`dev` 或 `prod`。各前端读取本端的 `.env.<环境>`，服务端读取 `service/env/<环境>.env`。进程注入优先。`API_BASE_URL` 填 API 根地址，`API_VERSION` 使用 `v1`、`v2` 等正整数版本段。`OIDC_CLIENT_API_VERSION` 单独指定用户中心版本。更换地址或版本后重新构建前端，preview 不使用代理。

默认回调为 `{API_BASE_URL}/{API_VERSION}/oauth/client/callback`。在用户中心「产品管理」精确登记，显式指定 `OIDC_CLIENT_REDIRECT_URI` 时必须匹配实际回调。
