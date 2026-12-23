import { forwardRef, ReactElement, useCallback, useEffect, useRef } from "react"
import { TransitionProps } from "./transition"
import { getReactElementRef, getTransitionProps, ownerWindow, reflow } from "./utils"
import { Transition } from "react-transition-group"
import { transitions } from "./createTransitions"
import { useForkRef } from "@whzhuke/usehook"
import { functionCommon } from "@whzhuke/common"
import React from "react"
interface SlideProps extends TransitionProps {
  appear?: boolean
  children: ReactElement<HTMLElement, any>
  container?: null | Element | ((element: Element) => Element)
  direction?: "left" | "right" | "up" | "down"
  easing?: TransitionProps["easing"]
  in?: TransitionProps["in"]
  ref?: React.Ref<Transition<HTMLElement>>
  timeout?: TransitionProps["timeout"]
  TransitionComponent?: typeof Transition
}
function getTranslateValue(direction, node, resolvedContainer) {
  const rect = node.getBoundingClientRect()
  const containerRect = resolvedContainer && resolvedContainer.getBoundingClientRect()
  const containerWindow = ownerWindow(node)
  let transform

  if (node.fakeTransform) {
    transform = node.fakeTransform
  } else {
    const computedStyle = containerWindow.getComputedStyle(node)
    transform = computedStyle.getPropertyValue("-webkit-transform") || computedStyle.getPropertyValue("transform")
  }

  let offsetX = 0
  let offsetY = 0

  if (transform && transform !== "none" && typeof transform === "string") {
    const transformValues = transform.split("(")[1].split(")")[0].split(",")
    offsetX = parseInt(transformValues[4], 10)
    offsetY = parseInt(transformValues[5], 10)
  }
  if (direction === "left") {
    if (containerRect) {
      return `translateX(${containerRect.right + offsetX - rect.left}px)`
    }

    return `translateX(${containerWindow.innerWidth + offsetX - rect.left}px)`
  }
  if (direction === "right") {
    if (containerRect) {
      return `translateX(-${rect.right - containerRect.left - offsetX}px)`
    }

    return `translateX(-${rect.left + rect.width - offsetX}px)`
  }

  if (direction === "up") {
    if (containerRect) {
      return `translateY(${containerRect.bottom + offsetY - rect.top}px)`
    }
    return `translateY(${containerWindow.innerHeight + offsetY - rect.top}px)`
  }

  // direction === 'down'
  if (containerRect) {
    return `translateY(-${rect.top - containerRect.top + rect.height - offsetY}px)`
  }
  return `translateY(-${rect.top + rect.height - offsetY}px)`
}

function resolveContainer(containerPropProp) {
  return typeof containerPropProp === "function" ? containerPropProp() : containerPropProp
}

export function setTranslateValue(direction, node, containerProp) {
  const resolvedContainer = resolveContainer(containerProp)
  const transform = getTranslateValue(direction, node, resolvedContainer)

  if (transform) {
    node.style.webkitTransform = transform
    node.style.transform = transform
  }
}

export const Slide = forwardRef((props: SlideProps, ref) => {
  const defaultEasing = {
    enter: transitions.easing.easeOut,
    exit: transitions.easing.sharp
  }

  const defaultTimeout = {
    enter: transitions.duration.enteringScreen,
    exit: transitions.duration.leavingScreen
  }

  const {
    addEndListener,
    appear = true,
    children,
    container: containerProp,
    direction = "down",
    easing: easingProp = defaultEasing,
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

  const childrenRef = useRef<HTMLElement>(null)
  const handleRef = useForkRef(getReactElementRef(children), childrenRef, ref)

  const normalizedTransitionCallback = (callback?: (node: HTMLElement, isAppearing?: boolean) => void) => (isAppearing?: boolean) => {
    if (callback) {
      if (isAppearing === undefined) {
        callback(childrenRef.current!)
      } else {
        callback(childrenRef.current!, isAppearing)
      }
    }
  }

  const handleEnter = normalizedTransitionCallback((node, isAppearing) => {
    setTranslateValue(direction, node, containerProp)
    reflow(node)
    if (onEnter) {
      onEnter(node, !!isAppearing)
    }
  })

  const handleEntering = normalizedTransitionCallback((node, isAppearing) => {
    const transitionProps = getTransitionProps(
      { timeout, style, easing: easingProp },
      {
        mode: "enter"
      }
    )

    node.style.webkitTransition = transitions.create("-webkit-transform", {
      ...transitionProps
    })

    node.style.transition = transitions.create("transform", {
      ...transitionProps
    })

    node.style.webkitTransform = "none"
    node.style.transform = "none"
    if (onEntering) {
      onEntering(node, !!isAppearing)
    }
  })

  const handleEntered = normalizedTransitionCallback(onEntered)
  const handleExiting = normalizedTransitionCallback(onExiting)

  const handleExit = normalizedTransitionCallback(node => {
    const transitionProps = getTransitionProps(
      { timeout, style, easing: easingProp },
      {
        mode: "exit"
      }
    )

    node.style.webkitTransition = transitions.create("-webkit-transform", transitionProps)
    node.style.transition = transitions.create("transform", transitionProps)

    setTranslateValue(direction, node, containerProp)

    if (onExit) {
      onExit(node)
    }
  })

  const handleExited = normalizedTransitionCallback(node => {
    node.style.webkitTransition = ""
    node.style.transition = ""

    if (onExited) {
      onExited(node)
    }
  })

  const handleAddEndListener = (next: () => void) => {
    if (addEndListener) {
      addEndListener(childrenRef.current!, next)
    }
  }

  const updatePosition = useCallback(() => {
    if (childrenRef.current) {
      setTranslateValue(direction, childrenRef.current, containerProp)
    }
  }, [direction, containerProp])

  useEffect(() => {
    if (inProp || direction === "down" || direction === "right") {
      return undefined
    }

    const handleResize = functionCommon.debounce(() => {
      if (childrenRef.current) {
        setTranslateValue(direction, childrenRef.current, containerProp)
      }
    })

    const containerWindow = ownerWindow(childrenRef.current!)
    containerWindow.addEventListener("resize", handleResize)
    return () => {
      handleResize.clear()
      containerWindow.removeEventListener("resize", handleResize)
    }
  }, [direction, inProp, containerProp])

  useEffect(() => {
    if (!inProp) {
      updatePosition()
    }
  }, [inProp, updatePosition])

  return (
    <TransitionComponent
      nodeRef={childrenRef}
      onEnter={handleEnter}
      onEntered={handleEntered}
      onEntering={handleEntering}
      onExit={handleExit}
      onExited={handleExited}
      onExiting={handleExiting}
      addEndListener={handleAddEndListener}
      appear={appear}
      in={inProp}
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
        return React.cloneElement(children, {
          ref: handleRef,
          style: {
            //@ts-ignore
            visibility: state === "exited" && !inProp ? "hidden" : undefined,
            ...style,
            ...children.props.style
          },
          ...restChildProps
        })
      }}
    </TransitionComponent>
  )
})
