import { CSSProperties, ReactElement, Ref, version } from "react"

export const reflow = (node: Element) => node.scrollTop

interface ComponentProps {
  easing: string | { enter?: string; exit?: string } | undefined
  style: CSSProperties | undefined
  timeout: string | number | { enter?: number; exit?: number }
}

interface Options {
  mode: "enter" | "exit"
}

interface TransitionProps {
  duration: string | number
  easing: string | undefined
  delay: string | undefined
}

export function getTransitionProps(props: ComponentProps, options: Options): TransitionProps {
  const { timeout, easing, style = {} } = props

  return {
    duration: style.transitionDuration ?? (typeof timeout === "number" ? timeout : timeout[options.mode] || 0),
    easing: style.transitionTimingFunction ?? (typeof easing === "object" ? easing[options.mode] : easing),
    delay: style.transitionDelay
  }
}
export function getReactElementRef(element: ReactElement): Ref<any> | null {
  if (parseInt(version, 10) >= 19) {
    return (element?.props as any)?.ref || null
  }
  return element?.["ref"] || null
}
export function ownerDocument(node: Node | null | undefined): Document {
  return (node && node.ownerDocument) || document
}

export function ownerWindow(node: Node | undefined): Window {
  const doc = ownerDocument(node)
  return doc.defaultView || window
}
