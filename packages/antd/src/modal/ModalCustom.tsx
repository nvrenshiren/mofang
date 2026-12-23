import { ModalFuncProps } from "antd"
import { ModalProxy, ModalRef } from "./ModalContext"
import React, { Suspense, createElement } from "react"
//@ts-ignore
import modalcss from "./modal.module.css"
export function ModalCustom<T = {}>(
  options: Omit<ModalFuncProps, "content"> & {
    content: React.FC<T & ModalRef>
    params?: T
  }
) {
  const { content, params, ...modalConf } = options
  const modalRef: Partial<ModalProxy> = {}
  modalRef.current = window.modalContext.info({
    maskClosable: false,
    keyboard: true,
    mask: true,
    centered: true,
    icon: null,
    okText: null,
    title: null,
    width: "auto",
    footer: null,
    modalRender(node) {
      return createElement(
        Suspense,
        {},
        createElement(
          "div",
          { className: modalcss.modal },
          createElement(content, { modalRef: modalRef, ...params! })
        )
      )
    },

    ...modalConf
  })
  return modalRef
}
