import { Spin } from "antd"
import React from "react"

const PageLoading: React.FC = () => {
  return (
    <div className="admin-public-state admin-page-loading">
      <Spin size="large" />
    </div>
  )
}
export default PageLoading
