export type PuzzleId = '2x2' | '3x3' | '4x4' | '5x5' | '6x6' | '7x7'

export interface PuzzleMeta {
  readonly id: PuzzleId
  readonly displayName: string
  readonly category: 'nxn'
  /** 默认打乱步数 (WCA 规则) */
  readonly scrambleLength: number
}

export interface SafeParseOk<M> { ok: true; moves: M[] }
export interface SafeParseErr { ok: false; error: string; index: number }
export type SafeParseResult<M> = SafeParseOk<M> | SafeParseErr

export interface ButtonSpec {
  readonly face: string
  readonly amount: 1 | 2 | 3
  /** 按钮上显示的文本 (e.g. "R", "R'", "R2", "Rw") */
  readonly label: string
  /** 键位提示 (可空) */
  readonly key?: string
}

export interface ButtonGroup {
  readonly label: string
  readonly kind: 'face' | 'slice' | 'wide' | 'rotation'
  readonly depth: number
  readonly buttons: readonly ButtonSpec[]
}

export interface KeyBinding<M> {
  readonly key: string
  /** 触发后 UI 高亮提示 (跟 ButtonSpec.label 对齐) */
  readonly faceLabel: string
  readonly move: M
}

export interface Puzzle<State, Move> {
  readonly meta: PuzzleMeta

  solved(): State
  apply(s: State, m: Move): State
  isSolved(s: State): boolean
  inverseMove(m: Move): Move

  parse(src: string): Move[]
  safeParse(src: string): SafeParseResult<Move>
  format(m: Move): string
  formatMoves(moves: readonly Move[]): string

  generateScramble(opts?: { length?: number; seed?: number }): Move[]

  /** UI: WCA 按钮面板的内容 (按组分类) */
  buttonGroups(): readonly ButtonGroup[]
  /** UI: 键盘绑定 */
  keymap(): readonly KeyBinding<Move>[]
}
