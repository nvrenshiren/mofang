import type { PuzzleEntry } from '../domain/puzzles/registry'
import { NxNCubeRenderer } from './puzzles/NxNCubeRenderer'
import type { PuzzleRenderer } from './PuzzleRenderer'

// 具体渲染器只在这里与注册信息配对。应用层通过 PuzzleRenderer 管理其生命周期。
export function createRenderer<S, M>(entry: PuzzleEntry): PuzzleRenderer<S, M> {
  return new NxNCubeRenderer(entry.order) as unknown as PuzzleRenderer<S, M>
}
