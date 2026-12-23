import React from "react"
import { Outlet } from "react-router"
import { Card } from "antd"
export default function Layout() {
  return (
    <Card
      className="admin-panel"
      styles={{ body: { padding: 24, minWidth: 0 } }}
    >
      <Outlet />
    </Card>
  )
}
