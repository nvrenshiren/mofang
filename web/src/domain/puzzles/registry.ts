import type { Puzzle, PuzzleId } from './Puzzle'
import { createNxNCube } from './nxn/NxNCube'

export interface PuzzleEntry {
  readonly id: PuzzleId
  readonly displayName: string
  readonly order: number
  createPuzzle(): Puzzle<unknown, unknown>
}

export const PUZZLES: readonly PuzzleEntry[] = [2, 3, 4, 5, 6, 7].map(order => {
  const { id, displayName } = createNxNCube(order).meta
  return { id, displayName, order, createPuzzle: () => createNxNCube(order) }
})

export function findPuzzle(id: PuzzleId): PuzzleEntry | undefined {
  return PUZZLES.find(p => p.id === id)
}
