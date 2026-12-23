import { Alert, Button, Result } from "antd"
import type { ErrorBoundaryProps } from "antd/es/alert/ErrorBoundary"
import React, { useCallback } from "react"
import {
  ErrorResponse,
  isRouteErrorResponse,
  useNavigate,
  useRouteError
} from "react-router"
// antd 的 Alert.ErrorBoundary render 返回类型含 Promise，与 React 18 JSX 约束冲突，
// 这里收窄为标准 ComponentType 以便作为 JSX 使用（运行时不变）
const ErrorBoundary =
  Alert.ErrorBoundary as React.ComponentType<ErrorBoundaryProps>
export default () => {
  const RouteError = useRouteError() as ErrorResponse
  const isRouteError = isRouteErrorResponse(RouteError)
  const navigate = useNavigate()
  const backHome = useCallback(() => {
    navigate("/", { replace: !0 })
  }, [])

  return (
    <div className="admin-public-state">
      <Result
        status={isRouteError ? (RouteError.status as any) : 500}
        title={isRouteError ? RouteError.statusText : "脚本错误"}
        subTitle={isRouteError ? RouteError.data : ""}
        extra={
          <Button type="primary" onClick={backHome}>
            返回首页
          </Button>
        }
      >
        <ErrorBoundary>
          <THRowError error={isRouteError ? RouteError["error"] : RouteError} />
        </ErrorBoundary>
      </Result>
    </div>
  )
}
const THRowError = (props: { error?: Error }) => {
  if (props.error) throw props.error
  return <></>
}
