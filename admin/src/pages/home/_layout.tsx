import { StoreContext } from "@/store"
import PageLoading from "@/components/utils/PageLoading"
import baseUserService from "@/services/base.user.service"
import sessionService from "@/services/session.service"
import { useMobx } from "@whzhuke/mobx"
import { ServiceCode } from "@whzhuke/interface"
import { Layout, Result, Button, Menu, Flex, Grid, Typography, type MenuProps } from "antd"
import React, { useContext, useEffect, useState } from "react"
import { Link, Outlet, useLocation } from "react-router"

const AdminLayout = useMobx(() => {
  const { UserStore } = useContext(StoreContext)
  const { pathname } = useLocation()
  const mobile = Grid.useBreakpoint().md === false
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState("")
  useEffect(() => {
    async function load() {
      const info = await baseUserService.info()
      if (info.code === ServiceCode.未登录) return
      if (!info.data) throw new Error("无法验证登录状态")
      UserStore.setUser(info.data)
      if (!info.data.adminAllowed) return
      const [menu] = await Promise.all([baseUserService.menu(), baseUserService.action()])
      UserStore.setMenu(menu.data)
    }
    load().catch(() => setError("无法加载后台，请重试")).finally(() => setChecking(false))
  }, [UserStore])
  async function login() {
    try {
      const result = await sessionService.login()
      location.assign(result.data.redirectTo)
    } catch {
      setError("无法连接用户中心，请重试")
    }
  }
  async function logout() {
    await sessionService.logout()
    location.assign("/")
  }
  if (checking) return <PageLoading />
  if (error) return <Result status="error" title={error} extra={<Button onClick={() => location.reload()}>重试</Button>} />
  if (!UserStore.user) return <Result title="管理后台" icon={null}
    extra={<Button type="primary" onClick={login}>使用逐科账号登录</Button>} />
  if (!UserStore.user.adminAllowed)
    return <Result status="403" title="当前账号没有后台权限" extra={<Button onClick={logout}>退出登录</Button>} />

  function items(list: typeof UserStore.MenuTreeNode): MenuProps["items"] {
    return list.map(item => ({
      key: item.link || item.id,
      label: !item.link ? item.title : item.type === "LINK"
        ? <a href={item.link} target="_blank" rel="noreferrer">{item.title}</a>
        : <Link to={item.link}>{item.title}</Link>,
      children: item.children ? items(item.children) : undefined
    }))
  }
  const allowed = pathname === "/home/dash" || UserStore.menu.some(m => m.link === pathname)
  const menu = <Menu mode={mobile ? "horizontal" : "inline"} items={items(UserStore.MenuTreeNode)}
    defaultOpenKeys={UserStore.MenuTreeNode.map(m => m.id)} selectedKeys={[pathname]} />
  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Flex align="center" justify="space-between" style={{ padding: "16px 24px", background: "white" }}>
        <Link to="/home/dash">管理后台</Link>
        <Flex align="center" gap={16}>
          <a href={ACCOUNT_WEB_URL}>Web</a>
          <Typography.Text>{UserStore.user.nickname}</Typography.Text>
          <Button onClick={logout}>退出登录</Button>
        </Flex>
      </Flex>
      {mobile && menu}
      <Layout>
        {!mobile && <Layout.Sider theme="light">{menu}</Layout.Sider>}
        <Layout.Content style={{ padding: mobile ? 8 : 24, minWidth: 0 }}>
          {allowed ? <Outlet /> : <Result status="403" title="没有该菜单的访问权限" />}
        </Layout.Content>
      </Layout>
    </Layout>
  )
})
export default AdminLayout
