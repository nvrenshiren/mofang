import type { ActionBus } from '../input/ActionBus'

export type ChallengeState = 'idle' | 'scrambling' | 'inspection' | 'solving' | 'finished'

export interface ChallengeFinish {
  ms: number
  at: number
}

export interface ChallengeDeps {
  isSolved(): boolean
  isBusy(): boolean
  tick?(): void
}

export type ChallengeController = ReturnType<typeof createChallengeController>

const INSPECTION_MS = 15_000

// 计时与界面刷新分开。即使渲染帧率降低，计时也以实际的观察截止时间为准。
export function createChallengeController(bus: ActionBus, deps: ChallengeDeps) {
  let state: ChallengeState = 'idle'
  let active = false
  let deadline = 0
  let startedAt = 0
  let resultMs = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<(s: ChallengeState) => void>()
  const finishListeners = new Set<(result: ChallengeFinish) => void>()

  function setState(next: ChallengeState) {
    state = next
    listeners.forEach(fn => fn(next))
  }

  function beginSolve() {
    clearTimeout(timer)
    startedAt = Date.now() - (performance.now() - deadline)
    setState('solving')
  }

  function inspect() {
    const remaining = deadline - performance.now()
    if (remaining <= 0) {
      beginSolve()
      return
    }
    if (remaining <= 3000) deps.tick?.()
    timer = setTimeout(inspect, Math.ceil(remaining > 3000 ? remaining - 3000 : Math.min(remaining, 1000)))
  }

  function waitForScramble() {
    if (deps.isBusy()) {
      timer = setTimeout(waitForScramble, 50)
      return
    }
    deadline = performance.now() + INSPECTION_MS
    setState('inspection')
    inspect()
  }

  function start() {
    if (!active || state === 'scrambling') return
    clearTimeout(timer)
    setState('scrambling')
    bus.dispatch({ type: 'scramble' })
    timer = setTimeout(waitForScramble, 150)
  }

  function getTimeMs(): number {
    if (state === 'inspection') return Math.max(0, deadline - performance.now())
    if (state === 'solving') return performance.now() - deadline
    return state === 'finished' ? resultMs : 0
  }

  function notifyMoveApplied() {
    if (state !== 'solving' || !deps.isSolved()) return
    resultMs = getTimeMs()
    finishListeners.forEach(fn => fn({ ms: resultMs, at: startedAt }))
    setState('finished')
  }

  function reset() {
    clearTimeout(timer)
    if (state !== 'idle') setState('idle')
  }

  function setActive(enabled: boolean) {
    active = enabled
    if (!enabled) reset()
  }

  bus.subscribe(action => {
    if (action.type !== 'request-start') return
    if (state === 'inspection') {
      deadline = Math.min(deadline, performance.now())
      beginSolve()
    } else {
      start()
    }
  })

  return {
    start, reset, notifyMoveApplied, setActive, getTimeMs,
    getState: () => state,
    isInputLocked: () => active && (state === 'scrambling' || state === 'inspection' || state === 'finished'),
    onStateChange(fn: (s: ChallengeState) => void) { listeners.add(fn) },
    onFinish(fn: (result: ChallengeFinish) => void) { finishListeners.add(fn) },
  }
}
