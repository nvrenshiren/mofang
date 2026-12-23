import { cloneElement, Component, forwardRef, ReactElement, Ref, useRef } from "react"
import { Transition } from "react-transition-group"
import { TransitionProps } from "./transition"
import { useForkRef, useTimeout } from "@whzhuke/usehook"
import { getReactElementRef, getTransitionProps, reflow } from "./utils"
import { transitions } from "./createTransitions"
import React from "react"

const isWebKit154 =
  typeof navigator !== "undefined" &&
  /^((?!chrome|android).)*(safari|mobile)/i.test(navigator.userAgent) &&
  /(os |version\/)15(.|_)4/i.test(navigator.userAgent)
interface GrowProps extends Omit<TransitionProps, "timeout"> {
  appear?: boolean
  children: ReactElement<HTMLElement, any>
  easing?: TransitionProps["easing"]
  in?: boolean
  ref?: Ref<Transition<HTMLElement>>
  timeout?: TransitionProps["timeout"] | "auto"
  TransitionComponent?: typeof Transition
}
function getScale(value: number) {
  return `scale(${value}, ${value ** 2})`
}
const styles = {
  entering: {
    opacity: 1,
    transform: getScale(1)
  },
  entered: {
    opacity: 1,
    transform: "none"
  }
}
export const Grow = forwardRef((props: GrowProps, ref) => {
  const {
    addEndListener,
    appear = true,
    children,
    easing,
    in: inProp,
    onEnter,
    onEntered,
    onEntering,
    onExit,
    onExited,
    onExiting,
    style,
    timeout = "auto",
    TransitionComponent = Transition,
    ...other
  } = props
  const timer = useTimeout()
  const autoTimeout = useRef<number>(0)

  const nodeRef = useRef<HTMLElement>(null)
  const handleRef = useForkRef(nodeRef, getReactElementRef(children), ref)

  const normalizedTransitionCallback = (callback?: (node: HTMLElement, isAppearing?: boolean) => void) => (maybeIsAppearing?: boolean) => {
    if (callback) {
      const node = nodeRef.current
      if (maybeIsAppearing === undefined) {
        callback(node!)
      } else {
        callback(node!, maybeIsAppearing)
      }
    }
  }

  const handleEntering = normalizedTransitionCallback(onEntering)

  const handleEnter = normalizedTransitionCallback((node: HTMLElement, isAppearing?: boolean) => {
    reflow(node)

    const {
      duration: transitionDuration,
      delay,
      easing: transitionTimingFunction
    } = getTransitionProps(
      { style, timeout, easing },
      {
        mode: "enter"
      }
    )

    let duration
    if (timeout === "auto") {
      duration = transitions.getAutoHeightDuration(node.clientHeight)
      autoTimeout.current = duration
    } else {
      duration = transitionDuration
    }

    node.style.transition = [
      transitions.create("opacity", {
        duration,
        delay
      }),
      transitions.create("transform", {
        duration: isWebKit154 ? duration : duration * 0.666,
        delay,
        easing: transitionTimingFunction
      })
    ].join(",")

    if (onEnter) {
      onEnter(node, isAppearing)
    }
  })

  const handleEntered = normalizedTransitionCallback(onEntered)

  const handleExiting = normalizedTransitionCallback(onExiting)

  const handleExit = normalizedTransitionCallback((node: HTMLElement) => {
    const {
      duration: transitionDuration,
      delay,
      easing: transitionTimingFunction
    } = getTransitionProps(
      { style, timeout, easing },
      {
        mode: "exit"
      }
    )

    let duration
    if (timeout === "auto") {
      duration = transitions.getAutoHeightDuration(node.clientHeight)
      autoTimeout.current = duration
    } else {
      duration = transitionDuration
    }
    node.style.transition = [
      transitions.create("opacity", {
        duration,
        delay
      }),
      transitions.create("transform", {
        duration: isWebKit154 ? duration : duration * 0.666,
        delay: isWebKit154 ? delay : delay || duration * 0.333,
        easing: transitionTimingFunction
      })
    ].join(",")
    node.style.opacity = "0"
    node.style.transform = getScale(0.75)

    if (onExit) {
      onExit(node)
    }
  })

  const handleExited = normalizedTransitionCallback(onExited)

  const handleAddEndListener = (next: () => void) => {
    if (timeout === "auto") {
      timer.start(autoTimeout.current || 0, next)
    }
    if (addEndListener) {
      addEndListener(nodeRef.current!, next)
    }
  }

  return (
    <TransitionComponent
      appear={appear}
      in={inProp}
      nodeRef={nodeRef}
      onEnter={handleEnter}
      onEntered={handleEntered}
      onEntering={handleEntering}
      onExit={handleExit}
      onExited={handleExited}
      onExiting={handleExiting}
      addEndListener={handleAddEndListener}
      timeout={timeout === "auto" ? 0 : timeout}
      {...other}
    >
      {(
        state,
        {
          //@ts-ignore
          ownerState,
          ...restChildProps
        }
      ) => {
        return cloneElement(children, {
          style: {
            //@ts-ignore
            opacity: 0,
            //@ts-ignore
            transform: getScale(0.75),
            //@ts-ignore
            visibility: state === "exited" && !inProp ? "hidden" : undefined,
            ...styles[state],
            ...style,
            ...children.props.style
          },
          ref: handleRef,
          ...restChildProps
        })
      }}
    </TransitionComponent>
  )
})
