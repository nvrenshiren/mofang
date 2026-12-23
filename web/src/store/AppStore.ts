import type { Action, ActionBus } from '../input/ActionBus'
import type { AppMode } from '../types'
import {
  appliedMoves,
  canRedo,
  canUndo,
  emptyHistory,
  push as historyPush,
  pushMany,
  redo as historyRedo,
  undo as historyUndo,
  type History,
} from '../domain/history/HistoryStack'
import type { Puzzle, PuzzleId } from '../domain/puzzles/Puzzle'
import type { PuzzleRenderer } from '../render/PuzzleRenderer'
import { createRenderer } from '../render/createRenderer'
import { findPuzzle } from '../domain/puzzles/registry'
import type { Stage } from '../render/Stage'

/**
 * 应用状态编排
 *
 * 泛型参数:
 *   S = 当前 puzzle 的 State 类型
 *   M = 当前 puzzle 的 Move 类型
 *
 * 默认 S = M = unknown — 应用入口 等场景里 puzzle 是运行时动态的, 编译期无法静态绑定.
 * 测试和单一谜题宿主可以传具体类型 (如 AppStore<NxNState, NxNMove>) 拿到强类型回调.
 *
 * 类型擦除点: 'move' Action 的 move 字段是 unknown (跨 puzzle 同质 bus), 在 handle('move')
 *           里我们假定 a.move 是当前 puzzle 的 M 类型 — 这是个运行时契约, 静态层用 as 显式标注.
 */

export interface StoreCallbacks<M> {
  onHistoryChanged?: (h: History<M>) => void
  onUserMove?: (move: M) => void
  onScrambleChanged?: (scramble: readonly M[]) => void
  onAnyMoveApplied?: (move: M) => void
  onModeChanged?: (mode: AppMode) => void
  onPuzzleChanged?: (puzzle: Puzzle<unknown, unknown>) => void
}

export class AppStore<S = unknown, M = unknown> {
  history: History<M> = emptyHistory<M>()
  mode: AppMode = 'training'
  currentScramble: M[] = []
  puzzle: Puzzle<S, M>
  renderer: PuzzleRenderer<S, M>
  state: S

  private stage: Stage | null = null
  reducedMotion = false
  private readonly bus: ActionBus
  private readonly cb: StoreCallbacks<M>

  constructor(bus: ActionBus, initialPuzzleId: PuzzleId, cb: StoreCallbacks<M> = {}) {
    this.bus = bus
    this.cb = cb

    const entry = findPuzzle(initialPuzzleId) ?? findPuzzle('3x3')!
    // registry 是异构存储 (Puzzle<unknown,unknown>); 这里向 <S, M> 投影是运行时契约
    this.puzzle = entry.createPuzzle() as Puzzle<S, M>
    this.renderer = createRenderer(entry)
    this.state = this.puzzle.solved()
    this.bindRenderer()

    bus.subscribe((a) => this.handle(a))
  }

  mount(stage: Stage): void {
    this.stage = stage
    this.renderer.mount(stage, this.state)
  }

  unmount(): void {
    this.renderer.unmount()
    this.stage = null
  }

  private bindRenderer(): void {
    if (this.stage) this.renderer.mount(this.stage, this.state)
    this.renderer.onMoveApplied = (m) => {
      this.state = this.puzzle.apply(this.state, m)
      this.cb.onAnyMoveApplied?.(m)
    }
  }

  switchPuzzle(id: PuzzleId): void {
    const entry = findPuzzle(id)
    if (!entry) return
    if (this.puzzle.meta.id === id) return

    this.renderer.unmount()

    // 切换后 S/M 静态类型不会变 (TS 强类型), 但运行时实际从一个谜题切到另一个;
    // 调用方有责任要么用 <unknown, unknown> 接受动态性, 要么自己重启 store
    this.puzzle = entry.createPuzzle() as Puzzle<S, M>
    this.renderer = createRenderer(entry)
    this.state = this.puzzle.solved()
    this.bindRenderer()

    this.history = emptyHistory<M>()
    this.currentScramble = []
    this.cb.onHistoryChanged?.(this.history)
    this.cb.onScrambleChanged?.(this.currentScramble)
    this.bus.dispatch({ type: 'clear-log' })
    this.cb.onPuzzleChanged?.(this.puzzle as Puzzle<unknown, unknown>)
  }

  finishSolve(moveCount: number) {
    // 在已还原的一帧截断快速连按产生的待播步骤。
    this.renderer.clearQueue()
    this.history = { moves: this.history.moves.slice(0, moveCount), cursor: moveCount }
    this.cb.onHistoryChanged?.(this.history)
  }

  private enqueue(move: M, duration = 165) {
    void this.renderer.enqueueMove(move, this.reducedMotion ? 0 : duration)
  }

  private handle(a: Action): void {
    switch (a.type) {
      case 'move': {
        // Bus 携带 unknown move; 这里假定当前 puzzle 接受这种 move
        const move = a.move as M
        if (a.source === 'scramble') {
          this.currentScramble = [...this.currentScramble, move]
          this.cb.onScrambleChanged?.(this.currentScramble)
          this.enqueue(move, 65)
        } else {
          this.history = historyPush(this.history, move)
          this.cb.onHistoryChanged?.(this.history)
          this.cb.onUserMove?.(move)
          this.enqueue(move)
        }
        break
      }

      case 'formula': {
        const moves = a.moves as readonly M[]
        this.history = pushMany(this.history, moves)
        this.cb.onHistoryChanged?.(this.history)
        for (const move of moves) {
          this.cb.onUserMove?.(move)
          this.enqueue(move)
        }
        break
      }

      case 'undo': {
        const r = historyUndo(this.history, (m) => this.puzzle.inverseMove(m))
        if (!r) return
        this.history = r.next
        this.cb.onHistoryChanged?.(this.history)
        this.enqueue(r.inverse)
        break
      }

      case 'redo': {
        const r = historyRedo(this.history)
        if (!r) return
        this.history = r.next
        this.cb.onHistoryChanged?.(this.history)
        this.enqueue(r.move)
        break
      }

      case 'reset':
      case 'scramble': {
        this.renderer.clearQueue()
        this.state = this.puzzle.solved()
        this.renderer.syncToState(this.state)
        this.history = emptyHistory<M>()
        this.currentScramble = []
        this.cb.onHistoryChanged?.(this.history)
        this.cb.onScrambleChanged?.(this.currentScramble)
        this.bus.dispatch({ type: 'clear-log' })
        if (a.type === 'reset') break
        this.currentScramble = this.puzzle.generateScramble({ length: this.puzzle.meta.scrambleLength })
        this.cb.onScrambleChanged?.(this.currentScramble)
        // 保留完整打乱序列，批量应用前段，仅展示末尾几步，控制高阶打乱时长。
        const split = Math.max(0, this.currentScramble.length - 10)
        for (const move of this.currentScramble.slice(0, split)) this.state = this.puzzle.apply(this.state, move)
        if (split) this.renderer.syncToState(this.state)
        for (const move of this.currentScramble.slice(split)) this.enqueue(move, 85)
        break
      }

      case 'mode-change':
        this.mode = a.mode
        this.cb.onModeChanged?.(a.mode)
        break

      case 'puzzle-change':
        this.switchPuzzle(a.puzzleId)
        break
    }
  }

  canUndo(): boolean { return canUndo(this.history) }
  canRedo(): boolean { return canRedo(this.history) }
  appliedMoves(): readonly M[] { return appliedMoves(this.history) }
}
