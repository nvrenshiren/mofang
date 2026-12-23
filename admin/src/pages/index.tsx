import React from "react"
import { Navigate } from "react-router"

/** 根入口和深链接共用后台布局的身份校验与资料加载。 */
export default function Page() {
  return <Navigate to="/home/dash" replace />
}
