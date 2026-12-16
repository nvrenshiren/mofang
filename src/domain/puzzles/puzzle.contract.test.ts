import { expect, it } from 'vitest'
import { PUZZLES } from './registry'

it.each(PUZZLES)('$id 打乱公式可无损重放，逆序还原每个块的位置和朝向', entry => {
  const puzzle = entry.createPuzzle()
  const initial = puzzle.solved()
  const scramble = puzzle.generateScramble({ seed: 42 })
  expect(puzzle.meta.id).toBe(entry.id)
  expect(scramble).toHaveLength(puzzle.meta.scrambleLength)
  expect(puzzle.parse(puzzle.formatMoves(scramble))).toEqual(scramble)

  const mixed = scramble.reduce(puzzle.apply, initial)
  expect(puzzle.isSolved(mixed)).toBe(false)
  const restored = scramble.reduceRight((s, m) => puzzle.apply(s, puzzle.inverseMove(m)), mixed)
  expect(restored).toEqual(initial)
  expect(puzzle.isSolved(restored)).toBe(true)
})

it.each(PUZZLES)('$id 面板记号和快捷键产生相同转动', entry => {
  const puzzle = entry.createPuzzle()
  const bindings = puzzle.keymap()
  const buttons = puzzle.buttonGroups().flatMap(group => group.buttons)
  const hints = buttons.filter(button => button.key).map(button => button.key)
  expect(hints.sort()).toEqual(bindings.map(binding => binding.key).sort())

  for (const binding of bindings) {
    const button = buttons.find(b => b.key === binding.key)
    expect(button?.label, binding.key).toBe(binding.faceLabel)
    expect(puzzle.parse(binding.faceLabel)).toEqual([binding.move])
  }
  for (const { label } of buttons) {
    expect(puzzle.formatMoves(puzzle.parse(label)), label).toBe(label)
  }
})
