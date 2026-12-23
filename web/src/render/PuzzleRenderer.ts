import type { Stage } from './Stage'

export interface PuzzleRenderer<State, Move> {
  /** 创建 mesh 并挂入 stage; 同时设置初始状态 */
  mount(stage: Stage, initialState: State): void
  /** 移除 mesh, 释放资源 */
  unmount(): void
  /** 强制对齐: 把 mesh 一次同步到指定状态 (不动画) */
  syncToState(state: State): void
  /** 入队一个 move 的动画 */
  enqueueMove(move: Move, durationMs: number): Promise<void>
  /** 清空动画队列 */
  clearQueue(): void
  /** 是否还有动画在播 */
  isBusy(): boolean
  /** 每个 move 完成时触发 (sfx / 求解检测) */
  onMoveApplied?: (move: Move) => void
}
