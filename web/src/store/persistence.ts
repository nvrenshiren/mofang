import type { AppMode } from '../types'

/**
 * 应用级偏好持久化 (模式 / 阶数 / 音效 / 主题 / 反向视角)
 * 挑战成绩另有 TimesStore 自己的持久化, 互不干扰
 */

import type { PuzzleId } from '../domain/puzzles/Puzzle'
import { findPuzzle } from '../domain/puzzles/registry'

const KEY = 'cubelab.v1'

export interface Persisted {
  mode: AppMode
  puzzleId: PuzzleId
  soundMuted: boolean
  showBack: boolean
  theme: 'light' | 'dark' | 'system'
}

const DEFAULT: Persisted = {
  mode: 'training',
  puzzleId: '3x3',
  soundMuted: false,
  showBack: true,
  theme: 'system',
}

export function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT
    const parsed = JSON.parse(raw) as Partial<Persisted>
    return {
      mode: parsed.mode === 'free' || parsed.mode === 'challenge' ? parsed.mode : DEFAULT.mode,
      puzzleId: parsed.puzzleId && findPuzzle(parsed.puzzleId) ? parsed.puzzleId : DEFAULT.puzzleId,
      soundMuted: parsed.soundMuted === true,
      showBack: parsed.showBack !== false,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : DEFAULT.theme,
    }
  } catch {
    return DEFAULT
  }
}

export function save(p: Persisted): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // 静默 (隐私模式 / 配额满)
  }
}
