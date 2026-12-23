import { createHash } from "node:crypto"
import * as oidc from "openid-client"

export class OidcError extends Error {
  constructor(code, message) {
    super(message)
    this.name = "OidcError"
    this.code = code
  }
}

// 协议库的异常可能携带请求或令牌。只向调用方返回可记录的分类和消息。
async function attempt(code, message, operation) {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof OidcError) throw error
    throw new OidcError(code, message)
  }
}

function checkedUrl(value, insecure) {
  const url = URL.canParse(value) && new URL(value)
  if (
    !url ||
    url.username ||
    url.password ||
    url.hash ||
    !(url.protocol === "https:" || (insecure && url.protocol === "http:"))
  ) {
    throw new OidcError(
      "configuration",
      "请配置有效的 HTTPS 地址，禁止凭据和片段"
    )
  }
  return url
}

function authProfile(tokens, clientId, subject) {
  const claims = tokens.claims()
  if (
    !claims?.sub ||
    typeof claims.sub !== "string" ||
    "jti" in claims ||
    "scope" in claims ||
    (subject && claims.sub !== subject) ||
    tokens.token_type !== "bearer" ||
    !tokens.refresh_token ||
    !Number.isFinite(tokens.expires_in) ||
    tokens.expires_in <= 0
  ) {
    throw new OidcError(
      "invalid_tokens",
      "令牌类型、用户身份或刷新凭据不符合约定"
    )
  }
  return {
    clientId,
    iss: claims.iss,
    sub: claims.sub,
    nickname: claims.nickname ?? null,
    picture: claims.picture ?? null,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    idToken: tokens.id_token,
    expiresIn: tokens.expires_in
  }
}

export function createOidcClient(options) {
  const {
    issuer,
    clientId,
    clientSecret,
    redirectUri,
    store,
    legacyApiVersion
  } = options
  const insecure = options.allowInsecureHttp === true
  const server = checkedUrl(issuer, insecure)
  if (
    server.search ||
    !clientId ||
    (legacyApiVersion && !/^[\w.-]+$/.test(legacyApiVersion))
  ) {
    throw new OidcError(
      "configuration",
      "请核对 issuer、clientId 和旧版接口版本"
    )
  }

  function requireLoginConfig() {
    checkedUrl(redirectUri, insecure)
    if (!clientSecret || !store?.save || !store?.consume) {
      throw new OidcError("configuration", "登录需要服务端密钥和一次性状态存储")
    }
  }

  // 兼容旧中心的 base64url 凭据，表单编码保留 - 和 _。
  function basicCredentials() {
    const encode = value =>
      new URLSearchParams({ v: value }).toString().slice(2)
    return (
      "Basic " +
      Buffer.from(encode(clientId) + ":" + encode(clientSecret)).toString(
        "base64"
      )
    )
  }

  // 限定在配置的用户中心，禁止重定向转发 Basic 凭据。旧服务只在标准入口不存在时回退。
  async function request(url, init) {
    if (checkedUrl(url, insecure).origin !== server.origin) {
      throw new OidcError("configuration", "用户中心端点与 issuer 不同源")
    }
    const params = init.body
    if (
      params instanceof URLSearchParams &&
      params.get("grant_type") === "authorization_code"
    ) {
      // 库从回调 URL 去除 query 并规范化路径，换码必须逐字使用原登记值。
      params.set("redirect_uri", redirectUri)
    }
    const response = await fetch(url, { ...init, redirect: "manual" })
    if (
      legacyApiVersion &&
      init.method === "GET" &&
      new URL(url).pathname.endsWith("/.well-known/openid-configuration") &&
      (response.status === 404 ||
        (response.status === 200 &&
          (await response.clone().json()).code === 1003))
    ) {
      const base = issuer.replace(/\/+$/, "")
      return fetch(
        `${base}/${legacyApiVersion}/oauth/oidc/.well-known/openid-configuration`,
        {
          ...init,
          redirect: "manual"
        }
      )
    }
    return response
  }

  async function discover() {
    const config = await oidc.discovery(
      server,
      clientId,
      { id_token_signed_response_alg: "RS256" },
      !clientSecret
        ? undefined
        : legacyApiVersion
          ? (_as, _client, _body, headers) =>
              headers.set("authorization", basicCredentials())
          : oidc.ClientSecretBasic(clientSecret),
      {
        timeout: 10,
        [oidc.customFetch]: request,
        execute: [
          oidc.enableNonRepudiationChecks,
          ...(insecure ? [oidc.allowInsecureRequests] : [])
        ]
      }
    )
    const metadata = config.serverMetadata()
    if (metadata.issuer !== issuer) {
      throw new OidcError("discovery", "Discovery 返回的 issuer 与配置不一致")
    }
    for (const endpoint of [
      metadata.authorization_endpoint,
      metadata.token_endpoint,
      metadata.jwks_uri,
      metadata.userinfo_endpoint,
      metadata.whzhuke_admin_mark_endpoint ?? issuer,
      metadata.end_session_endpoint ?? issuer
    ]) {
      if (checkedUrl(endpoint, insecure).origin !== server.origin) {
        throw new OidcError("discovery", "请核对用户中心端点与 issuer 的来源")
      }
    }
    return config
  }

  let pending
  let validUntil = 0
  function provider() {
    if (!pending || Date.now() >= validUntil) {
      validUntil = Date.now() + 300_000
      pending = attempt(
        "discovery",
        "无法获取用户中心 Discovery，请核对 issuer 和代理配置",
        discover
      ).catch(error => {
        pending = undefined
        throw error
      })
    }
    return pending
  }

  function stateKey(sessionId, state) {
    if (!sessionId || typeof sessionId !== "string" || !state) {
      throw new OidcError("state", "会话或 state 无效，请重新发起登录")
    }
    const digest = createHash("sha256")
      .update(JSON.stringify([issuer, clientId, redirectUri, sessionId, state]))
      .digest("hex")
    return "oauth:client:state:" + digest
  }

  function checkSession(session) {
    if (
      !session?.sub ||
      session.iss !== issuer ||
      session.clientId !== clientId
    ) {
      throw new OidcError("invalid_tokens", "会话与用户中心不匹配")
    }
  }

  return {
    async metadata() {
      return (await provider()).serverMetadata()
    },

    async startLogin(sessionId) {
      requireLoginConfig()
      const state = oidc.randomState()
      const key = stateKey(sessionId, state)
      const nonce = oidc.randomNonce()
      const codeVerifier = oidc.randomPKCECodeVerifier()
      const url = oidc.buildAuthorizationUrl(await provider(), {
        redirect_uri: redirectUri,
        scope: "openid",
        response_type: "code",
        state,
        nonce,
        code_challenge: await oidc.calculatePKCECodeChallenge(codeVerifier),
        code_challenge_method: "S256"
      })
      await attempt("store", "无法保存登录状态", () =>
        store.save(key, JSON.stringify({ nonce, codeVerifier }), 600)
      )
      return url.href
    },

    async callback(sessionId, params) {
      requireLoginConfig()
      const query = new URLSearchParams(params)
      const state = query.get("state")
      if (query.getAll("state").length !== 1) {
        throw new OidcError("state", "请重新发起登录，回调需包含唯一的 state")
      }
      const key = stateKey(sessionId, state)
      const saved = await attempt("store", "无法读取登录状态", async () =>
        JSON.parse(await store.consume(key))
      )
      if (!saved?.nonce || !saved.codeVerifier) {
        throw new OidcError("state", "state 无效或已过期，请重新发起登录")
      }
      if (query.has("error"))
        throw new OidcError("denied", "用户中心未授权，请重新发起登录")
      if (query.getAll("code").length !== 1 || !query.get("code")) {
        throw new OidcError("callback", "回调缺少有效的授权码")
      }
      const url = new URL(redirectUri)
      url.search = query.toString()
      return attempt(
        "exchange",
        "换取 token 或验证 ID Token 失败，请核对客户端配置并重新登录",
        async () => {
          const tokens = await oidc.authorizationCodeGrant(
            await provider(),
            url,
            {
              pkceCodeVerifier: saved.codeVerifier,
              expectedState: state,
              expectedNonce: saved.nonce,
              idTokenExpected: true
            }
          )
          return authProfile(tokens, clientId)
        }
      )
    },

    async userInfo(session) {
      checkSession(session)
      return attempt(
        "userinfo",
        "无法确认当前用户身份或产品访问权限",
        async () =>
          oidc.fetchUserInfo(await provider(), session.accessToken, session.sub)
      )
    },

    async refresh(session) {
      checkSession(session)
      return attempt("refresh", "令牌续期失败，请重新登录", async () =>
        authProfile(
          await oidc.refreshTokenGrant(await provider(), session.refreshToken),
          clientId,
          session.sub
        )
      )
    },

    async isProductAdmin(session) {
      checkSession(session)
      return attempt("admin_mark", "无法确认当前产品管理员资格", async () => {
        const endpoint = (await provider()).serverMetadata()
          .whzhuke_admin_mark_endpoint
        if (!endpoint || !clientSecret) throw new Error()
        const response = await request(endpoint, {
          method: "POST",
          headers: { Authorization: basicCredentials() },
          body: new URLSearchParams({ user_id: session.sub }),
          signal: AbortSignal.timeout(10_000)
        })
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (typeof data.isAdmin !== "boolean") throw new Error()
        return data.isAdmin
      })
    },

    async endSession(session) {
      checkSession(session)
      return attempt("end_session", "用户中心登出请求未完成", async () => {
        if (!session.idToken) throw new Error()
        const url = oidc.buildEndSessionUrl(await provider(), {
          id_token_hint: session.idToken
        })
        const response = await request(url, {
          method: "GET",
          signal: AbortSignal.timeout(10_000)
        })
        if (!response.ok || (await response.json()).ok !== true)
          throw new Error()
      })
    }
  }
}
