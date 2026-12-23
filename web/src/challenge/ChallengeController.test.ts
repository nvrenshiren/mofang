import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ActionBus } from '../input/ActionBus'
import { createChallengeController } from './ChallengeController'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
})
afterEach(() => vi.useRealTimers())

function setup() {
  const bus = new ActionBus()
  const isBusy = vi.fn(() => false)
  const isSolved = vi.fn(() => false)
  const clock = createChallengeController(bus, { isBusy, isSolved })
  const finish = vi.fn()
  clock.onFinish(finish)
  return { bus, clock, isBusy, isSolved, finish }
}

it('只有激活的挑战能开始，重复点击不打断打乱，动画结束后才开始观察', () => {
  const { bus, clock, isBusy } = setup()
  const scramble = vi.fn()
  bus.subscribe(action => {
    if (action.type === 'scramble') scramble()
  })
  const start = () => bus.dispatch({ type: 'request-start' })
  start()
  expect(scramble).not.toHaveBeenCalled()
  clock.setActive(true)
  isBusy.mockReturnValue(true)
  start()
  start()
  vi.advanceTimersByTime(1200)
  expect(scramble).toHaveBeenCalledOnce()
  expect(clock.getState()).toBe('scrambling')
  isBusy.mockReturnValue(false)
  vi.advanceTimersToNextTimer()
  expect(clock.getState()).toBe('inspection')
  expect(clock.getTimeMs()).toBe(15_000)
})

it('观察 15 秒后开始计时，仅在首次还原时停表并保存一次成绩', () => {
  const { clock, isSolved, finish } = setup()
  clock.setActive(true)
  clock.start()
  vi.advanceTimersToNextTimer()
  vi.advanceTimersByTime(14_999)
  expect(clock.getState()).toBe('inspection')
  vi.advanceTimersByTime(1)
  const at = Date.now()
  clock.notifyMoveApplied()
  expect(clock.getState()).toBe('solving')
  vi.advanceTimersByTime(610)
  isSolved.mockReturnValue(true)
  clock.notifyMoveApplied()
  vi.advanceTimersByTime(500)
  clock.notifyMoveApplied()
  expect(clock.getState()).toBe('finished')
  expect(clock.getTimeMs()).toBe(610)
  expect(finish).toHaveBeenCalledOnce()
  expect(finish).toHaveBeenCalledWith({ ms: 610, at })
})

it('中途退出取消倒计时，旧定时器不会启动下一局', () => {
  const { clock } = setup()
  clock.setActive(true)
  clock.start()
  vi.advanceTimersToNextTimer()
  clock.setActive(false)
  expect(vi.getTimerCount()).toBe(0)
  expect(clock.getState()).toBe('idle')
  expect(clock.getTimeMs()).toBe(0)
})
