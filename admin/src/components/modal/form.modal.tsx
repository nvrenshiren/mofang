import { CloseOutlined } from "@ant-design/icons"
import { Button, Card } from "antd"
import React, { useCallback } from "react"

import { ModalRef } from "@whzhuke/antd"

export interface FormProps {
  onDone?: (params?: any) => void
}

interface Props {
  title: string
  formEle: React.FC
  formProps?: any
}

/**
 * 通用 FormModal 包装
 *
 * 返回值：
 * - 用户点击"取消"或 X：resolve(false)
 * - FormEle 调用 onDone() 不传参：resolve(true) — 兼容原 boolean 用法
 * - FormEle 调用 onDone(result)：resolve(result) — 透传结果对象
 *
 * 这样既保持原有 `if (done) {...}` 的 boolean 行为，
 * 又支持 audit.tsx 这种需要拿到 result 对象的场景。
 */
export const FormModal = (props: Props & ModalRef<boolean | any>) => {
  const {
    modalRef,
    resolve,
    formEle: FormEle,
    formProps = {},
    title = "弹窗"
  } = props

  const closeModal = useCallback(() => {
    modalRef.current?.destroy()
    resolve?.(!1)
  }, [])
  const onDone = useCallback((result?: any) => {
    modalRef.current?.destroy()
    // 向后兼容：未传参时按 boolean(true) 处理，保持原有调用方式
    resolve?.(result === undefined ? !0 : result)
  }, [])

  return (
    <Card
      className="admin-form-modal"
      title={title}
      extra={
        <Button size="small" type="text" onClick={closeModal}>
          <CloseOutlined />
        </Button>
      }
    >
      <FormEle {...formProps} onDone={onDone} />
    </Card>
  )
}
