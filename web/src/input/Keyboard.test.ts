import { expect, it, vi } from 'vitest'
import { createNxNCube } from '../domain/puzzles/nxn/NxNCube'
import { ActionBus, type Action } from './ActionBus'
import { handleKeyboardEvent, type KeyboardEventLike } from './Keyboard'

function press(key: string, options: Partial<KeyboardEventLike> = {}, challenge = false) {
  const bus = new ActionBus()
  const actions: Action[] = []
  bus.subscribe(action => actions.push(action))
  const preventDefault = vi.fn()
  handleKeyboardEvent({
    key, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false,
    repeat: false, target: null, preventDefault, ...options,
  }, bus, { getPuzzle: () => createNxNCube(3), isChallengeMode: () => challenge })
  return { actions, preventDefault }
}

it.each([
  [2, 'ruf'],
  [3, 'rufldbmes'],
  [4, 'rufldb'],
  [5, 'rufldbmes'],
  [6, 'rufldb'],
  [7, 'rufldbmes'],
] as const)('%i 阶只提供适用的面转、中层和整转键', (order, faces) => {
  const keys = createNxNCube(order).keymap().map(k => k.key)
  expect(keys.sort()).toEqual([...faces, ';', '[', '-'].sort())
})

it.each([
  ['R', {}, 'R'],
  ['R', { shiftKey: true }, "R'"],
  ['r', { altKey: true }, 'R2'],
  [':', { shiftKey: true }, "y'"],
] as const)('快捷键 %s %j 的高亮和动作一致', (key, options, label) => {
  const { actions, preventDefault } = press(key, options)
  expect(actions).toContainEqual({ type: 'flash-button', faceLabel: label })
  expect(actions).toContainEqual({ type: 'move', source: 'keyboard', move: createNxNCube(3).parse(label)[0] })
  expect(preventDefault).toHaveBeenCalled()
})

it('支持跨平台撤销和重做，挑战中禁用撤销、重做和重置', () => {
  for (const [key, options, type] of [
    ['z', { ctrlKey: true }, 'undo'],
    ['z', { metaKey: true }, 'undo'],
    ['z', { ctrlKey: true, shiftKey: true }, 'redo'],
    ['y', { ctrlKey: true }, 'redo'],
    ['Escape', {}, 'reset'],
  ] as const) {
    expect(press(key, options).actions).toEqual([{ type }])
    expect(press(key, options, true).actions).toEqual([])
  }
  expect(press(' ').actions).toEqual([{ type: 'scramble' }])
  expect(press(' ', {}, true).actions).toEqual([{ type: 'request-start' }])
})

it('不抢占表单输入、输入法组合、按键重复或其他快捷键', () => {
  const targets = ['INPUT', 'TEXTAREA', 'SELECT'].map(tagName => ({ target: { tagName } as unknown as EventTarget }))
  for (const options of [...targets, { repeat: true }, { isComposing: true }, { defaultPrevented: true }, { ctrlKey: true }]) {
    const result = press('r', options)
    expect(result.actions).toEqual([])
    expect(result.preventDefault).not.toHaveBeenCalled()
  }
  expect(press('q').actions).toEqual([])
})
