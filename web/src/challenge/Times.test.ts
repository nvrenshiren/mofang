import { Storage } from 'happy-dom'
import { beforeEach } from 'vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectiveMs, formatMs, TimesStore } from './Times'

function results(count: number) {
  const times = new TimesStore('3x3')
  for (let i = 1; i <= count; i++) {
    times.add({ at: i, ms: i * 1000, penalty: 'ok', scramble: [], solveMoves: [] })
  }
  return times
}

beforeEach(() => { vi.stubGlobal('localStorage', new Storage()) })

afterEach(() => vi.unstubAllGlobals())

describe('挑战成绩', () => {
  it('罚时、取消罚时和 DNF 改变最佳成绩与去极值平均', () => {
    const times = results(5)
    expect(times.ao12()).toBeNull()
    expect(times.ao5()).toBe(3000)
    times.setPenalty(0, 'plus2')
    expect(times.best()?.index).toBe(1)
    expect(effectiveMs(times.records[0]!)).toBe(3000)
    times.setPenalty(0, 'ok')
    times.setPenalty(4, 'dnf')
    expect(times.ao5()).toBe(3000)
    times.setPenalty(3, 'dnf')
    expect(times.ao5()).toBeNull()
    expect(formatMs(effectiveMs(times.records[3]!))).toBe('DNF')
    expect(formatMs(65848)).toBe('1:05.84')
  })

  it('保留最近 100 局，修改、删除和清空都会持久化', () => {
    const times = results(101)
    expect(times.records).toHaveLength(100)
    expect(times.ao12()).toBe(95500)
    times.remove(0)
    expect(new TimesStore('3x3').best()?.record.ms).toBe(3000)
    times.clear()
    expect(new TimesStore('3x3').records).toEqual([])
  })
})

it('有损坏的记录时仍能加载其他有效成绩', () => {
  const key = 'cubelab.times.3x3.v1'
  const valid = results(1).records[0]
  localStorage.setItem(key, JSON.stringify({ records: [null, {}, valid, { ...valid, ms: -10 }] }))
  const restored = new TimesStore('3x3')
  expect(restored.records).toEqual([valid])
  expect(restored.best()?.record.ms).toBe(1000)
})
