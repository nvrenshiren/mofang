import { sfx } from '../audio/Sfx'
import { createChallengeController } from '../challenge/ChallengeController'
import { TimesStore } from '../challenge/Times'
import { ActionBus, type Action } from '../input/ActionBus'
import { AppStore } from './AppStore'
import { load, save, type Persisted } from './persistence'

type Settings = Pick<Persisted, 'theme' | 'soundMuted' | 'showBack'>

// 单个工作台的状态边界。组件只订阅快照，高频的相机和时间更新留在对应视图。
export function createSession() {
  let preferences = load()
  let logStart = 0
  let solved = true
  let solveCount = 0
  const listeners = new Set<() => void>()
  const bus = new ActionBus()
  const store = new AppStore(bus, preferences.puzzleId, {
    onHistoryChanged: history => { logStart = Math.min(logStart, history.cursor) },
    onAnyMoveApplied() {
      const wasSolved = solved
      solved = isSolved()
      if (!store.reducedMotion) sfx.clack()
      if (solved && !wasSolved && store.mode !== 'challenge' && !store.renderer.isBusy()) sfx.chime()
      if (challenge.getState() === 'solving') solveCount++
      challenge.notifyMoveApplied()
      if (!store.renderer.isBusy()) publish()
    },
    onModeChanged(mode) {
      challenge.setActive(mode === 'challenge')
      persist({ mode })
    },
    onPuzzleChanged(puzzle) {
      unsubscribeTimes()
      times = new TimesStore(puzzle.meta.id)
      unsubscribeTimes = times.subscribe(publish)
      challenge.reset()
      persist({ puzzleId: puzzle.meta.id })
    },
  })
  const isSolved = () => store.puzzle.isSolved(store.state)
  const challenge = createChallengeController(bus, {
    isSolved,
    isBusy: () => store.renderer.isBusy(),
    tick: () => sfx.tick(),
  })
  store.mode = preferences.mode
  challenge.setActive(store.mode === 'challenge')
  let times = new TimesStore(store.puzzle.meta.id)
  let unsubscribeTimes = times.subscribe(publish)

  function persist(patch: Partial<Persisted>) {
    preferences = { ...preferences, ...patch }
    save(preferences)
  }

  function read() {
    return {
      puzzle: store.puzzle,
      mode: store.mode,
      history: store.history,
      logStart,
      scramble: store.currentScramble,
      busy: store.renderer.isBusy(),
      solved,
      phase: challenge.getState(),
      times,
      preferences,
    }
  }
  let snapshot = read()
  function publish() {
    snapshot = read()
    listeners.forEach(notify => notify())
  }

  challenge.onStateChange(phase => {
    if (phase === 'solving') solveCount = 0
    publish()
  })
  challenge.onFinish(({ ms, at }) => {
    sfx.chime()
    store.finishSolve(solveCount)
    times.add({ at, ms, solveMoves: [...store.appliedMoves()], scramble: store.currentScramble.slice(), penalty: 'ok' })
  })
  bus.subscribe(action => {
    if (action.type === 'flash-button') return
    if (action.type === 'clear-log') logStart = store.history.cursor
    if (action.type === 'reset' || action.type === 'puzzle-change') solved = isSolved()
    publish()
  })

  return {
    store, bus, challenge,
    dispatch: (action: Action) => bus.dispatch(action),
    getSnapshot: () => snapshot,
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => { listeners.delete(fn) }
    },
    configure(settings: Partial<Settings>) {
      persist(settings)
      sfx.setMuted(preferences.soundMuted)
      publish()
    },
  }
}

export type Session = ReturnType<typeof createSession>
