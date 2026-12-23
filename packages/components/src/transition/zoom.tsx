import { cloneElement, forwardRef, ReactElement, Ref, useRef } from "react"
import { transitions } from "./createTransitions"
import { TransitionProps } from "./transition"
import { Transition } from "react-transition-group"
import { useForkRef } from "@whzhuke/usehook"
import { getReactElementRef, getTransitionProps, reflow } from "./utils"
import React from "react"
export interface ZoomProps extends TransitionProps {
  appear?: boolean
  children: ReactElement<HTMLElement, any>
  easing?: TransitionProps["easing"]
  in?: boolean
  ref?: Ref<Transition<HTMLElement>>
  timeout?: TransitionProps["timeout"]
  TransitionComponent?: typeof Transition
}
const styles = {
  entering: {
    transform: "none"
  },
  entered: {
    transform: "none"
  }
}

export const Zoom = forwardRef((props: ZoomProps, ref) => {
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

  const handleEnter = normalizedTransitionCallback((node, isAppearing) => {
    reflow(node)

    const transitionProps = getTransitionProps(
      { style, timeout, easing },
      {
        mode: "enter"
      }
    )
    node.style.webkitTransition = transitions.create("transform", transitionProps)
    node.style.transition = transitions.create("transform", transitionProps)
    if (onEnter) {
      onEnter(node, !!isAppearing)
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

    node.style.webkitTransition = transitions.create("transform", transitionProps)
    node.style.transition = transitions.create("transform", transitionProps)
    if (onExit) {
      onExit(node)
    }
  })

  const handleExited = normalizedTransitionCallback(onExited)

  const handleAddEndListener = next => {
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
            transform: "scale(0)",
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
