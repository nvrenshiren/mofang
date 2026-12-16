import type { Stage } from '../render/Stage'
import type { FreeOrbit } from '../render/FreeOrbit'
import { pickCube, resolveDrag, type CubeHit } from '../render/puzzles/CubeDrag'
import { NxNCubeRenderer } from '../render/puzzles/NxNCubeRenderer'
import type { Session } from '../store/session'

interface Point { x: number; y: number }
interface Drag extends Point {
  id: number
  renderer: NxNCubeRenderer
  hit: CubeHit | null
  turn: ReturnType<typeof resolveDrag>
}

export function installCubeGestures(stage: Stage, orbit: FreeOrbit, session: Session) {
  const { store, challenge, bus, dispatch } = session
  const target = stage.container
  const events = new AbortController()
  const { signal } = events
  const pointers = new Map<number, Point>()
  let drag: Drag | null = null
  let pinch = 0
  const canTurn = () => store.mode !== 'challenge' || challenge.getState() === 'solving'

  function distance() {
    const [a, b] = pointers.values()
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }

  function cancel() {
    drag?.renderer.cancelPreview(!store.reducedMotion)
    drag = null
  }

  function reset() {
    cancel()
    pointers.clear()
    pinch = 0
  }

  function down(event: PointerEvent) {
    const renderer = store.renderer
    if (event.button !== 0 || !canTurn() || !(renderer instanceof NxNCubeRenderer)) return
    const { pointerId: id, clientX: x, clientY: y } = event
    const rect = target.getBoundingClientRect()
    const hit = pickCube({ camera: stage.camera, width: rect.width, height: rect.height },
      renderer.N, x - rect.left, y - rect.top)
    if (!hit && store.mode !== 'free' && !pointers.size) return
    target.setPointerCapture(id)
    pointers.set(id, { x, y })
    if (pointers.size > 1) {
      cancel()
      pinch = distance()
      return
    }
    drag = { id, x, y, hit, renderer, turn: null }
  }

  function move(event: PointerEvent) {
    const { pointerId: id, clientX: x, clientY: y } = event
    if (!pointers.has(id)) return
    pointers.set(id, { x, y })
    if (pointers.size > 1) {
      const next = distance()
      if (store.mode === 'free' && next > 8 && pinch > 8) orbit.zoom(pinch / next)
      pinch = next
      return
    }
    if (drag?.id !== id) return
    const dx = x - drag.x
    const dy = y - drag.y
    if (!drag.hit) {
      orbit.rotate(-dx * 0.008, -dy * 0.008)
      drag.x = x
      drag.y = y
      return
    }
    drag.turn = resolveDrag(drag.hit, dx, dy, drag.turn?.axis)
    if (drag.turn) drag.renderer.previewTurn(drag.turn.move, drag.turn.progress)
  }

  function end(event: PointerEvent) {
    const id = event.pointerId
    if (!pointers.has(id)) return
    if (event.type === 'pointerup' && drag?.id === id) move(event)
    pointers.delete(id)
    if (drag?.id !== id) return
    const turn = drag.turn
    if (event.type !== 'pointerup' || !turn?.commit || !canTurn() || drag.renderer !== store.renderer) {
      cancel()
      return
    }
    drag = null
    dispatch({ type: 'move', source: 'gesture', move: turn.move })
    dispatch({ type: 'flash-button', faceLabel: store.puzzle.format(turn.move) })
  }

  // 轮廓内的触摸交给 Pointer Events，避免系统滚动惯性吞掉紧接着的按键点击。
  target.querySelector<HTMLElement>('.turn-surface')?.addEventListener('touchstart', event => {
    if (event.cancelable) event.preventDefault()
  }, { passive: false, signal })
  target.addEventListener('pointerdown', down, { signal })
  target.addEventListener('pointermove', move, { signal })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    target.addEventListener(name, end, { signal })
  }
  target.addEventListener('wheel', event => {
    if (store.mode !== 'free' || event.ctrlKey || pointers.size) return
    event.preventDefault()
    orbit.zoom(1 + event.deltaY * 0.0008)
  }, { passive: false, signal })
  window.addEventListener('blur', reset, { signal })
  window.addEventListener('resize', reset, { signal })
  const unsubscribe = bus.subscribe(action => {
    if (action.type !== 'flash-button' && action.type !== 'clear-log') reset()
  })
  return () => {
    reset()
    unsubscribe()
    events.abort()
  }
}
