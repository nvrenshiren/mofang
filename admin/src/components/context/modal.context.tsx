import { ModalContext } from "@whzhuke/antd"
import React, { PropsWithChildren } from "react"
export const ModalProvider: React.FC<PropsWithChildren> = props => {
  return <ModalContext>{props.children}</ModalContext>
}
