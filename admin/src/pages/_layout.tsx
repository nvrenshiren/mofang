import { StoreContextProvider } from "@/store"
import { functionCommon } from "@whzhuke/common"
import React, { useEffect } from "react"

import { ListProvider } from "@/components/context/list.context"

import { ModalProvider } from "@/components/context/modal.context"
import "dayjs/locale/zh-cn"
import { Outlet } from "react-router"
import { ScrollRestoration } from "react-router-dom"
const Locale = "zh-CN"

const Layout: React.FC = () => {
  useEffect(() => {
    const app = document.body.classList
    const { mobile, iPhone, iPad, android, ios, weixin, qq } =
      functionCommon.browser()
    app.add(Locale)
    mobile ? app.add("mobile") : app.add("pc")
    iPhone && app.add("iPhone")
    iPad && app.add("iPad")
    android && app.add("android")
    ios && app.add("ios")
    weixin && app.add("weixin")
    qq && app.add("qq")
  }, [])

  return (
    <StoreContextProvider>
      <ListProvider>
        <ModalProvider>
          <ScrollRestoration />
          <Outlet />
        </ModalProvider>
      </ListProvider>
    </StoreContextProvider>
  )
}
export default Layout
