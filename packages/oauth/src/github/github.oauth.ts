import axios from "axios"
import { OAuthPlatform } from "../oauth.enum"
import {
  BrowserOAuthProvider,
  OAuthAuthorizeParams,
  OAuthUserProfile,
  OAuthVerifyError,
  OAuthVerifyParams
} from "../types"
import { fetchJson } from "../jwks"

declare global {
  namespace EnvData {
    interface Data {
      /** GitHub OAuth App Client ID(public) */
      GITHUB_CLIENT_ID: string
      /** GitHub OAuth App Client Secret(confidential) */
      GITHUB_CLIENT_SECRET: string
    }
  }
}

interface GitHubTokenRes {
  access_token: string
  token_type?: string
  scope?: string
  error?: string
  error_description?: string
}
interface GitHubUser {
  id: number
  login: string
  email: string | null
  avatar_url: string
  name: string | null
}
interface GitHubEmail {
  email: string
  primary: boolean
  verified: boolean
}

interface GitHubOAuthConfig {
  clientId: string
  clientSecret: string
  /** 返回给客户端的邮箱?默认 false(GitHub 邮箱可能未公开,以 /user 公开字段为准) */
  includeEmail?: boolean
}

/**
 * GitHub OAuth2 授权码模式:
 * code → client_secret 换 access_token → 拉 /user(公开邮箱直接带上)。
 * GitHub 无 OIDC,无 id_token,必须服务端换 token。
 *
 * 配置:支持构造时外部传入;未传字段回退 process.env(GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET)。
 */
export class GithubOAuthProvider implements BrowserOAuthProvider {
  readonly type = OAuthPlatform.GitHub
  readonly browser = { supportsPkce: true, requiresNonce: false }
  private readonly config: GitHubOAuthConfig

  constructor(config?: Partial<GitHubOAuthConfig>) {
    this.config = {
      clientId: config?.clientId ?? process.env["GITHUB_CLIENT_ID"] ?? "",
      clientSecret:
        config?.clientSecret ?? process.env["GITHUB_CLIENT_SECRET"] ?? "",
      includeEmail: config?.includeEmail
    }
  }

  isBrowserConfigured(_redirectUri?: string) {
    return !!this.config.clientId && !!this.config.clientSecret
  }

  buildAuthorizeUrl(params: OAuthAuthorizeParams): string {
    if (!this.isBrowserConfigured())
      throw new OAuthVerifyError("GitHub 登录尚未配置")
    if (!params.state || !params.codeChallenge)
      throw new OAuthVerifyError("GitHub 授权缺少 state 或 PKCE")
    const url = new URL("https://github.com/login/oauth/authorize")
    url.search = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: params.redirectUri,
      state: params.state,
      code_challenge: params.codeChallenge,
      code_challenge_method: "S256",
      ...(this.config.includeEmail ? { scope: "user:email" } : {})
    }).toString()
    return url.toString()
  }

  async verify(params: OAuthVerifyParams): Promise<OAuthUserProfile> {
    const code = params.code
    if (!code) throw new OAuthVerifyError("缺少 GitHub 授权码 code")

    const token = await this.exchangeCode(code, params)
    const user = await this.fetchUser(token.access_token)
    if (!Number.isSafeInteger(user.id) || user.id <= 0)
      throw new OAuthVerifyError("GitHub 未返回有效用户标识")

    let email: string | null = user.email
    let emailVerified = false
    if (this.config.includeEmail && !email) {
      // 公开邮箱为空时,尝试拉 /user/emails(需 scope=user:email),取 primary + verified
      const emails = await this.fetchEmails(token.access_token).catch(() => [])
      const primary = emails.find(e => e.primary && e.verified)
      if (primary) {
        email = primary.email
        emailVerified = true
      }
    } else if (email) {
      // GitHub 公开邮箱已由 GitHub 验证
      emailVerified = true
    }

    return {
      openId: String(user.id),
      email,
      emailVerified,
      name: user.name || user.login,
      avatar: user.avatar_url
    }
  }

  async exchangeCode(
    code: string,
    params: OAuthVerifyParams
  ): Promise<GitHubTokenRes> {
    const { data: res } = await axios
      .post<GitHubTokenRes>(
        "https://github.com/login/oauth/access_token",
        {
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          code,
          redirect_uri: params.redirectUri,
          code_verifier: params.codeVerifier
        },
        { headers: { Accept: "application/json" }, timeout: 10_000 }
      )
      .catch(() => {
        throw new OAuthVerifyError("GitHub 换取令牌失败，请重新发起登录")
      })
    if (res.error || typeof res.access_token !== "string" || !res.access_token)
      throw new OAuthVerifyError("GitHub 授权失败，请重新发起登录")
    return res
  }

  private async fetchUser(accessToken: string): Promise<GitHubUser> {
    try {
      return await fetchJson<GitHubUser>("https://api.github.com/user", {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      })
    } catch {
      throw new OAuthVerifyError("GitHub 拉取用户失败，请重新发起登录")
    }
  }

  private async fetchEmails(accessToken: string): Promise<GitHubEmail[]> {
    const res = await axios.get<GitHubEmail[]>(
      "https://api.github.com/user/emails",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 10_000
      }
    )
    return res.data
  }
}
