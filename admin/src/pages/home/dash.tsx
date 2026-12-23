import React, { useContext } from "react"
import { Card, Empty, List } from "antd"
import { StoreContext } from "@/store"
import { Link } from "react-router"

export default function Page() {
  const { UserStore } = useContext(StoreContext)
  return (
    <Card title="管理后台">
      <List dataSource={UserStore.menu.filter(item => item.link && item.type === "ROUTE")}
        locale={{ emptyText: <Empty description="尚未分配菜单" /> }}
        renderItem={item => <List.Item><Link to={item.link!}>{item.title}</Link></List.Item>} />
    </Card>
  )
}
