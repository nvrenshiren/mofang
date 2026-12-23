import { Modal, ModalFuncProps } from "antd"
import { ModalStaticFunctions } from "antd/lib/modal/confirm"

import React from "react"

declare global {
  interface Window {
    modalContext: Omit<ModalStaticFunctions, "warn">
  }
}
export interface ModalRef<V = {}> {
  modalRef: ModalProxy
  resolve?: (value: V | PromiseLike<V>) => void
  reject?: (reason?: any) => void
}
export interface ModalReturn {
  destroy: () => void
  update: (configUpdate: ModalFuncProps | ((prevConfig: ModalFuncProps) => ModalFuncProps)) => void
}
export interface ModalProxy {
  current?: ModalReturn
}
export const ModalContext: React.PropsWithChildren<any> = props => {
  const [modal, contextHolder] = Modal.useModal()
  window.modalContext = modal
  return (
    <>
      {props.children}
      {contextHolder}
    </>
  )
}
