import { useForkRef } from "@whzhuke/usehook"
import React, { cloneElement, forwardRef, ReactElement, useRef } from "react"
import { Transition } from "react-transition-group"
import { transitions } from "./createTransitions"
import { TransitionProps } from "./transition"
import { getReactElementRef, getTransitionProps, reflow } from "./utils"
interface FadeProps extends Omit<TransitionProps, "children"> {
  appear?: boolean
  children: ReactElement<HTMLElement, any>
  easing?: TransitionProps["easing"]
  in?: boolean
  ref?: React.Ref<Transition<HTMLElement>>
  timeout?: TransitionProps["timeout"]
  TransitionComponent?: typeof Transition
}
const styles = {
  entering: {
    opacity: 1
  },
  entered: {
    opacity: 1
  }
}

export const Fade = forwardRef((props: FadeProps, ref) => {
  const defaultTimeout = {
    enter: transitions.duration.enteringScreen,
    exit: transitions.duration.leavingScreen
  }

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
    timeout = defaultTimeout,

    TransitionComponent = Transition,
    ...other
  } = props

  const enableStrictModeCompat = true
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

    const transitionProps = getTransitionProps(
      { style, timeout, easing },
      {
        mode: "enter"
      }
    )

    node.style.webkitTransition = transitions.create("opacity", transitionProps)
    node.style.transition = transitions.create("opacity", transitionProps)

    if (onEnter) {
      onEnter(node, isAppearing)
    }
  })

  const handleEntered = normalizedTransitionCallback(onEntered)

  const handleExiting = normalizedTransitionCallback(onExiting)

  const handleExit = normalizedTransitionCallback(node => {
    const transitionProps = getTransitionProps(
      { style, timeout, easing },
      {
        mode: "exit"
      }
    )

    node.style.webkitTransition = transitions.create("opacity", transitionProps)
    node.style.transition = transitions.create("opacity", transitionProps)

    if (onExit) {
      onExit(node)
    }
  })

  const handleExited = normalizedTransitionCallback(onExited)

  const handleAddEndListener = (next: () => void) => {
    if (addEndListener) {
      addEndListener(nodeRef.current!, next)
    }
  }

  return (
    <TransitionComponent
      appear={appear}
      in={inProp}
      nodeRef={enableStrictModeCompat ? nodeRef : undefined}
      onEnter={handleEnter}
      onEntered={handleEntered}
      onEntering={handleEntering}
      onExit={handleExit}
      onExited={handleExited}
      onExiting={handleExiting}
      addEndListener={handleAddEndListener}
      timeout={timeout}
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
