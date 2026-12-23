import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { apply } from '../../domain/math/Mat3'
import { createNxNCube } from '../../domain/puzzles/nxn/NxNCube'
import { rotationOf } from '../../domain/puzzles/nxn/NxNMoves'
import { axisVectorFor, signedAngleFor } from './NxNCubeRenderer'

it('动画结束角度与逻辑旋转一致，避免转层结束时跳回', () => {
  const puzzle = createNxNCube(7)
  // 三个分量绝对值不同，能区分绕错轴、转向相反和半圈变四分之一圈。
  const point = [1, 2, 3] as const
  for (const { label } of puzzle.buttonGroups().flatMap(group => group.buttons)) {
    const move = puzzle.parse(label)[0]!
    const axis = axisVectorFor(move.face)
    const actual = new Vector3(...point).applyAxisAngle(axis, signedAngleFor(move))
    const expected = new Vector3(...apply(rotationOf(move), point))
    expect(actual.distanceTo(expected), label).toBeLessThan(1e-8)
  }
})
