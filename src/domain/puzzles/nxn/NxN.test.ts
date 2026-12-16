import { describe, expect, it } from 'vitest'
import { PUZZLES } from '../registry'
import { createNxNCube } from './NxNCube'

const lengths = [11, 20, 45, 60, 80, 100]

it('注册表覆盖二至七阶，各阶的默认打乱长度与面板一致', () => {
  expect(PUZZLES.map(p => p.order)).toEqual([2, 3, 4, 5, 6, 7])
  expect(PUZZLES.map(p => p.createPuzzle().meta.scrambleLength)).toEqual(lengths)
})

it.each(PUZZLES)('$id 的打乱符合层宽、面和相邻转轴规则', ({ order }) => {
  const puzzle = createNxNCube(order)
  const moves = puzzle.generateScramble({ seed: 42 })
  expect(moves).toHaveLength(lengths[order - 2]!)
  const faces = moves.map(move => move.face).join('')
  expect(faces).toMatch(order === 2 ? /^[RUF]+$/ : /^[RLUDFB]+$/)
  expect(faces).not.toMatch(/(.)\1/)
  expect(faces).not.toMatch(/[RL]{3}|[UD]{3}|[FB]{3}/)
  const depths = Array.from({ length: Math.floor(order / 2) }, (_, i) => i + 1)
  expect(new Set(moves.map(move => move.depth))).toEqual(new Set(depths))
})

it('同一打乱种子和步数可以复现局面', () => {
  const cube = createNxNCube(4)
  const options = { seed: 999, length: 12 }
  const moves = cube.generateScramble(options)
  expect(moves).toHaveLength(12)
  expect(cube.generateScramble(options)).toEqual(moves)
})

it.each(PUZZLES)('$id 可见块数量正确，转层与整体旋转的作用范围不同', ({ order }) => {
  const cube = createNxNCube(order)
  const initial = cube.solved()
  expect(initial.cubies).toHaveLength(order ** 3 - (order - 2) ** 3)
  const turn = (formula: string) => cube.parse(formula).reduce(cube.apply, initial)
  const moved = (formula: string) => turn(formula).cubies.filter(c =>
    c.orientation.some((v, i) => v !== initial.cubies[c.id]!.orientation[i]),
  ).length
  expect(moved('R')).toBe(order ** 2)
  if (order % 2) expect(moved('M')).toBe(4 * (order - 1))
  if (order >= 4) expect(moved('Rw')).toBe(order ** 2 + 4 * (order - 1))
  const rotated = turn('x')
  expect(rotated).not.toEqual(initial)
  expect(cube.isSolved(rotated)).toBe(true)
})

it('重复六次四步公式完整还原位置和朝向', () => {
  const cube = createNxNCube(3)
  const cycle = "(R U R' U')"
  const initial = cube.solved()
  expect(cube.isSolved(cube.parse(cycle).reduce(cube.apply, initial))).toBe(false)
  expect(cube.parse(cycle + '6').reduce(cube.apply, initial)).toEqual(initial)
})

it('空输入不产生转动，小写宽层、三层和整体旋转解析到正确深度', () => {
  const cube = createNxNCube(6)
  expect(cube.safeParse('')).toEqual({ ok: true, moves: [] })
  expect(cube.parse('r 3Rw x')).toEqual([
    { face: 'R', depth: 2, amount: 1 },
    { face: 'R', depth: 3, amount: 1 },
    { face: 'x', depth: 6, amount: 1 },
  ])
})

describe('公式输入边界', () => {
  it('拒绝偶数阶空转、零层和超出范围的宽层，保留合法宽层和整体转动', () => {
    const cube = createNxNCube(4)
    for (const invalid of ['M', 'E2', "S'", '0Rw', '4Lw', '99Bw']) {
      expect(cube.safeParse(invalid).ok).toBe(false)
      expect(() => cube.parse(invalid)).toThrow()
    }
    expect(cube.formatMoves(cube.parse("Rw 3Fw' x y z"))).toBe("Rw 3Fw' x y z")
    expect(createNxNCube(3).safeParse('M E S r').ok).toBe(true)
  })

  it('识别未结束的注释，限制深层递归和分组指数展开', () => {
    const cube = createNxNCube(3)
    expect(cube.safeParse('R /* 未完成').ok).toBe(false)
    expect(cube.safeParse('('.repeat(200) + 'F' + ')'.repeat(200)).ok).toBe(false)
    expect(cube.safeParse('((U)999)999').ok).toBe(false)
    expect(cube.parse("(R /* 注释 */ U R' U')6")).toHaveLength(24)
  })
})
