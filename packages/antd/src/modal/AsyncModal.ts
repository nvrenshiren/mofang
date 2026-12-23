import { ModalFuncProps } from "antd"
import { createElement, Suspense } from "react"
import { ModalProxy, ModalRef } from "./ModalContext"
//@ts-ignore
import modalcss from "./modal.module.css"

/**
 * 从 Modal content 组件的 props 中提取 ModalRef 的 V 类型
 * 例如：FormModal 是 `React.FC<Props & ModalRef<boolean>>`，则 InferModalV 推断为 boolean
 */
type InferModalV<C> =
  C extends React.ComponentType<infer P>
    ? P extends ModalRef<infer V>
      ? V
      : never
    : never

/**
 * 返回类型：
 * - 未显式提供 V 时（V = never），从 content 推断 V 类型
 * - 显式提供 V 时，使用显式 V 类型
 *
 * 注：返回 Promise<V> 而非 Promise<V | undefined>，因为：
 * 1. 关闭/取消的语义由调用方决定（FormModal 用 resolve(false)，ImageCropModal 用 reject()）
 * 2. 显式添加 | undefined 会污染类型推断（如 upload.check.ts 的 CropImage 期望 Promise<RcFile>）
 * 3. 调用方用 `if (done) { ... }` 已能正确处理"未完成"的情况
 */
type AsyncModalReturn<C, V> = [V] extends [never] ? InferModalV<C> : V

/**
 * 异步弹窗 Hook
 *
 * V 类型推断规则：
 * 1. 显式指定：AsyncModal<{ successCount: number; failCount: number }>({ content: FormModal })
 *    → 返回 Promise<{ successCount; failCount }>
 * 2. 从 content 推断：AsyncModal({ content: FormModal })
 *    → 返回 Promise<boolean>
 * 3. 默认 any：AsyncModal({ content: () => null })
 *    → 返回 Promise<any>
 */
export function AsyncModal<
  V = never,
  C extends React.ComponentType<any> = React.ComponentType<any>
>(
  options: Omit<ModalFuncProps, "content"> & {
    content: C
    params?: Partial<Omit<React.ComponentProps<C>, keyof ModalRef<any>>>
  }
): Promise<AsyncModalReturn<C, V>> {
  type R = AsyncModalReturn<C, V>
  return new Promise<R>((resolve, reject) => {
    const { content, params, ...modalConf } = options
    const modalRef: Partial<ModalProxy> = {}
    modalRef.current = window.modalContext.info({
      keyboard: true,
      mask: { enabled: !0, closable: !0 },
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
            createElement(content, {
              modalRef: modalRef,
              resolve,
              reject,
              ...params!
            })
          )
        )
      },
      ...modalConf
    })
  })
}
