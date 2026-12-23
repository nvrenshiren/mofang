# @whzhuke/oidc-client

逐科用户中心的 Node.js 服务端接入模块，使用 ESM 和 `openid-client` 6，附 TypeScript 声明。仅用于能保管密钥的后端。浏览器只接收跳转地址和产品自己的会话 Cookie。

## 安装

本仓库的消费包使用 `pnpm --filter <包名> add @whzhuke/oidc-client@workspace:*`。跨仓库可从用户中心仓库根目录执行以下命令生成私有安装包，将 tgz 放进产品仓库受控的依赖目录，再在产品后端执行安装命令。无需发布到公共仓库。

```sh
pnpm --filter @whzhuke/oidc-client pack --pack-destination ./artifacts
# 在产品后端安装已复制到 vendor 的文件
pnpm add ./vendor/whzhuke-oidc-client-0.1.0.tgz
```

## 登录与回调

在用户中心的“产品管理 → 接入指南”选择回调，复制配置。将密钥占位符替换为产品服务端从密钥管理服务取到的值。下面的示例使用 ioredis 和 Redis 6.2+，`config`、`redis`、`sessions` 由产品注入。低版本 Redis 可用单条 Lua 脚本原子读取并删除。

```js
import { createOidcClient } from "@whzhuke/oidc-client"

export function productLogin(config, redis, sessions) {
  const oidc = createOidcClient({
    ...config,
    store: {
      save: (key, value, ttl) => redis.setex(key, ttl, value),
      consume: key => redis.getdel(key)
    }
  })

  return {
    // GET /login，产品创建临时会话，并将返回地址作为 302 Location。
    async login(req, res) {
      const sessionId = await sessions.start(req, res)
      return res.redirect(await oidc.startLogin(sessionId))
    },

    // GET /callback，从原临时会话取 ID，原样传入回调参数。
    async callback(req, res) {
      const sessionId = await sessions.requireId(req)
      const params = new URL(req.originalUrl, config.redirectUri).searchParams
      const session = await oidc.callback(sessionId, params)
      const profile = await oidc.userInfo(session)
      await sessions.replace(req, res, {
        identity: { issuer: session.iss, sub: session.sub },
        profile,
        oidc: session
      })
      return res.redirect("/")
    }
  }
}
```

- 每个产品客户端复用一个实例。配置中的 `issuer` 必须与签发值逐字相同。标准 Discovery 和端点限定为同源 HTTPS，元数据缓存 5 分钟。仅受控本地联调可显式传 `allowInsecureHttp: true`。老版本逐科中心可传 `legacyApiVersion: "v1"`，只在标准入口返回 404 或旧版接口不存在码时回退。
- `sessions.start` 在后端生成不可预测的会话 ID，写入 HttpOnly、Secure、SameSite=Lax 的 Cookie。每次授权有独立的 state、nonce 和 S256 PKCE。Redis 状态 600 秒后到期，发起和回调须使用同一个产品会话。不能用浏览器传入的 state 充当会话 ID。
- 只在已登记的回调路由执行 `callback`。先原子消费状态，再换码、验证 JWKS 签名、RS256、issuer、audience、有效期、nonce 和令牌类型。失败后重新发起授权。成功后 `sessions.replace` 应轮换会话 ID，把令牌保存在受控服务端。不要把返回对象写进客户端可读 Cookie、响应、URL 或日志。
- `OidcError.code` 区分配置、发现、状态、拒绝、换码、令牌及后续请求错误。失败时终止当前流程，只记录分类和请求追踪号。代理与 APM 应隐藏授权回调和登出查询串、认证头、换码和刷新请求体。

## 会话和权限

以下方法的 `session` 只能取自本产品服务端存储的回调或续期结果。用户标识采用 `iss` 和 `sub` 的组合。

| 调用 | 处理方式 |
| --- | --- |
| `await oidc.metadata()` | 获取已核对 issuer 和端点来源的元数据。 |
| `await oidc.userInfo(session)` | 使用 access token 在线检查身份和产品访问状态，返回的 sub 必须与原用户相同。 |
| `await oidc.refresh(session)` | 按会话串行刷新，在锁内重新读取最新会话并原子替换整组凭据。不要并发复用旧 refresh token。失败要求重新登录。 |
| `await oidc.isProductAdmin(session)` | 仅产品后台需要。返回 true 表示当前产品超级管理员，false 再检查本地角色。异常时拒绝管理请求。 |
| `await oidc.endSession(session)` | 仅在用户明确选择全局退出时调用。有效的 ID Token 提示会触发中心全局吊销，过期提示也可能收到幂等成功。无论响应如何均应清理产品本地会话。 |

产品普通退出只清理本地会话。其他产品的独立会话、离线验签或缓存不会因为中心已接受登出请求而自动消失。
