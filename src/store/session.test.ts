import { Storage } from 'happy-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Group } from 'three'
import type { Stage } from '../render/Stage'
import { createSession } from './session'
import { load } from './persistence'

function setup() {
  const session = createSession()
  let advance = (_seconds: number) => {}
  const stage = {
    cubeRoot: new Group(),
    addUpdater(update: typeof advance) {
      advance = update
      return () => { advance = () => {} }
    },
    invalidate: vi.fn(),
  }
  session.store.mount(stage as unknown as Stage)
  return { ...session, root: stage.cubeRoot, advance: (seconds: number) => advance(seconds) }
}

beforeEach(() => { vi.stubGlobal('localStorage', new Storage()) })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('练习工作台', () => {
  it('恢复旧版偏好，主题和反向视角补默认值', () => {
    localStorage.setItem('cubelab.v1', JSON.stringify({ mode: 'free', puzzleId: '4x4', soundMuted: true }))
    const session = createSession()
    expect(session.getSnapshot().mode).toBe('free')
    expect(session.getSnapshot().puzzle.meta.id).toBe('4x4')
    expect(session.getSnapshot().preferences).toMatchObject({ theme: 'system', showBack: true, soundMuted: true })
    session.configure({ showBack: false, theme: 'dark' })
    session.dispatch({ type: 'mode-change', mode: 'challenge' })
    expect(createSession().getSnapshot().preferences).toMatchObject({ theme: 'dark', showBack: false, mode: 'challenge' })
  })

  it('损坏的本地存储不影响启动', () => {
    localStorage.setItem('cubelab.v1', '{')
    expect(load().puzzleId).toBe('3x3')
    localStorage.setItem('cubelab.v1', '{"mode":"unknown","puzzleId":"8x8"}')
    expect(createSession().getSnapshot().puzzle.meta.id).toBe('3x3')
    expect(load().mode).toBe('training')
  })

  it('动画开始和结束更新快照，取消订阅后停止通知', () => {
    const { subscribe, store, dispatch, getSnapshot, advance } = setup()
    const notify = vi.fn()
    const unsubscribe = subscribe(notify)
    dispatch({ type: 'move', move: store.puzzle.parse('R')[0], source: 'keyboard' })
    expect(getSnapshot().busy).toBe(true)
    expect(notify).toHaveBeenCalledOnce()
    advance(.24)
    expect(getSnapshot()).toMatchObject({ busy: false, solved: false })
    unsubscribe()
    notify.mockClear()
    dispatch({ type: 'undo' })
    advance(.24)
    expect(getSnapshot().solved).toBe(true)
    expect(notify).not.toHaveBeenCalled()
    store.unmount()
  })

  it('清空日志保留撤销能力，重置中断的转动不会在后续帧重现', () => {
    const { store, dispatch, getSnapshot, advance } = setup()
    const [move] = store.puzzle.parse('F')
    dispatch({ type: 'move', move, source: 'button' })
    advance(.22)
    dispatch({ type: 'clear-log' })
    expect(getSnapshot().logStart).toBe(1)
    dispatch({ type: 'move', move, source: 'button' })
    advance(.1)
    expect(store.canUndo()).toBe(true)
    expect(getSnapshot().logStart).toBe(1)
    dispatch({ type: 'reset' })
    advance(1)
    expect(getSnapshot()).toMatchObject({ busy: false, solved: true, logStart: 0 })
    expect(store.appliedMoves()).toEqual([])
  })

  it('同阶保留进度，换阶中断转动并移除旧模型和历史', () => {
    const { store, dispatch, getSnapshot, advance, root } = setup()
    const previous = root.children[0]
    dispatch({ type: 'move', move: store.puzzle.parse('U')[0], source: 'keyboard' })
    advance(.05)
    dispatch({ type: 'puzzle-change', puzzleId: '3x3' })
    expect(store.appliedMoves()).toHaveLength(1)
    dispatch({ type: 'puzzle-change', puzzleId: '4x4' })
    advance(1)
    expect(root.children).toHaveLength(1)
    expect(root.children[0]).not.toBe(previous)
    expect(getSnapshot()).toMatchObject({ busy: false, solved: true, scramble: [], history: { cursor: 0 } })
    store.unmount()
    expect(root.children).toHaveLength(0)
  })

  it('批量执行公式只发布一次入队快照，每一步仍能单独撤销', () => {
    const { store, dispatch, getSnapshot, advance, subscribe } = setup()
    const notify = vi.fn()
    subscribe(notify)
    const moves = store.puzzle.parse("R U R' U'")
    dispatch({ type: 'formula', moves })
    expect(notify).toHaveBeenCalledOnce()
    expect(getSnapshot().history.cursor).toBe(4)
    dispatch({ type: 'undo' })
    for (let i = 0; i < 5; i++) advance(.24)
    expect(store.appliedMoves()).toEqual(moves.slice(0, 3))
    expect(getSnapshot().busy).toBe(false)
    store.unmount()
  })

  it('减少动效时一帧应用打乱，挑战保存完整解法并按阶分开', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
    const { store, dispatch, getSnapshot, advance } = setup()
    store.reducedMotion = true
    dispatch({ type: 'mode-change', mode: 'challenge' })
    vi.spyOn(store.puzzle, 'generateScramble').mockReturnValue(store.puzzle.parse('R U'))
    dispatch({ type: 'request-start' })
    advance(0)
    expect(store.renderer.isBusy()).toBe(false)
    vi.advanceTimersToNextTimer()
    vi.advanceTimersByTime(16_000)
    expect(getSnapshot().phase).toBe('solving')
    const moves = store.puzzle.parse("U' R'")
    dispatch({ type: 'move', move: moves[0], source: 'keyboard' })
    advance(0)
    dispatch({ type: 'clear-log' })
    dispatch({ type: 'move', move: moves[1], source: 'keyboard' })
    dispatch({ type: 'move', move: moves[0], source: 'keyboard' })
    advance(0)
    expect(getSnapshot().phase).toBe('finished')
    expect(store.appliedMoves()).toEqual(moves)
    expect(getSnapshot().solved).toBe(true)
    expect(getSnapshot().times.records[0]).toMatchObject({ solveMoves: moves, ms: 1000 })
    dispatch({ type: 'puzzle-change', puzzleId: '2x2' })
    expect(getSnapshot()).toMatchObject({ phase: 'idle', mode: 'challenge' })
    expect(getSnapshot().times.records).toEqual([])
    dispatch({ type: 'puzzle-change', puzzleId: '3x3' })
    expect(getSnapshot().times.best()?.record.ms).toBe(1000)
    store.unmount()
  })
})

it('高阶快速打乱与逐步应用相同，保留完整打乱和独立的还原步骤', () => {
  const { store, dispatch, getSnapshot, advance } = setup()
  dispatch({ type: 'puzzle-change', puzzleId: '7x7' })
  dispatch({ type: 'scramble' })
  expect(store.currentScramble).toHaveLength(100)
  const expected = store.currentScramble.reduce(store.puzzle.apply, store.puzzle.solved())
  for (let i = 0; i < 60; i++) advance(1 / 60)
  expect(getSnapshot().busy).toBe(false)
  expect(store.state).toEqual(expected)
  expect(store.appliedMoves()).toEqual([])
  dispatch({ type: 'reset' })
  expect(getSnapshot().solved).toBe(true)
  store.unmount()
})

it('提前结束观察不重新打乱，不会在原截止时间重启计时', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
  const { store, dispatch, challenge, advance } = setup()
  store.reducedMotion = true
  dispatch({ type: 'mode-change', mode: 'challenge' })
  dispatch({ type: 'request-start' })
  advance(0)
  const scramble = store.currentScramble
  vi.advanceTimersByTime(1000)
  dispatch({ type: 'request-start' })
  expect(challenge.getState()).toBe('solving')
  expect(store.currentScramble).toBe(scramble)
  vi.advanceTimersByTime(16000)
  expect(challenge.getTimeMs()).toBe(16000)
  store.unmount()
})
