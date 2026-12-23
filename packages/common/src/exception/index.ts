export class Exception extends Error {
  constructor(
    code: number,
    message: string,
    source?: string,
    params?: unknown
  ) {
    super()
    this.code = code
    this.message = message
    this.source = source || ""
    this.params = params ?? {}
  }
  code: number = 0
  message: string = ""
  source: string = ""
  params: unknown
}

/**
 * 无条件抛出业务异常(携带错误码)。
 *
 * 取代旧的 `Assert(false, code, message)` —— 名字即语义,不再有「第一参为 false 才抛」
 * 的反直觉陷阱。返回类型 `never` 让 TS 知道其后代码不可达。
 */
export function throwBiz(
  code: number,
  message = "错误",
  source?: string
): never {
  throw new Exception(code, message, source)
}

/**
 * 断言 `condition` 成立,不成立则抛出业务异常 —— 作守卫用。
 *
 * `asserts condition` 谓词会让 TS 在调用之后自动收窄类型(消除大量 `xxx!` 非空断言)。
 *
 * @example
 *   assertBiz(user, ServiceCode.不存在, "用户不存在")
 *   // 此后 user 被收窄为非空
 */
export function assertBiz(
  condition: unknown,
  code: number,
  message = "错误"
): asserts condition {
  if (!condition) throw new Exception(code, message)
}

/**
 * OAuth2/OIDC 协议异常(RFC 6749 §5.2):
 * 协议端点(token/userinfo 等)不套业务信封,裸返回 `{ error, error_description }` + 真实 HTTP 状态码,
 * 由 error-handler 特判解包。error 取值如 invalid_client / invalid_grant / invalid_token / invalid_request。
 */
export class OAuthError extends Error {
  constructor(
    public readonly error: string,
    message: string,
    public readonly status: number = 400
  ) {
    super(message)
  }
}
