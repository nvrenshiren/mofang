import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, Focus, Grid3X3, Maximize, Minimize, Minus, Play, Plus, Redo2, RotateCcw, Shuffle, Undo2 } from 'lucide-react'
import { Button, IconButton } from '../../components/shadcn/button'
import { PUZZLES } from '../../domain/puzzles/registry'
import type { PuzzleId } from '../../domain/puzzles/Puzzle'
import logo from '../../theme/cubelab.svg'
import { Stage } from '../../render/Stage'
import { FreeOrbit } from '../../render/FreeOrbit'
import { installCubeGestures } from '../../input/CubeGestures'
import { useSession, useStore } from '../../store/StoreProvider'
import { ChallengeClock } from './ChallengePanel'
import { TouchKeys } from './TouchKeys'

function PuzzleSelect({ onSelect }: { onSelect(): void }) {
  const { phase, puzzle } = useStore()
  const { dispatch } = useSession()
  return <label className="puzzle-select">
    <Grid3X3 />
    <select aria-label="魔方阶数" data-role="puzzle" value={puzzle.meta.id} disabled={phase !== 'idle' && phase !== 'finished'}
      onChange={event => {
        dispatch({ type: 'puzzle-change', puzzleId: event.target.value as PuzzleId })
        onSelect()
      }}>
      {PUZZLES.map(entry => <option value={entry.id} key={entry.id}>{entry.displayName}</option>)}
    </select>
    <ChevronDown />
  </label>
}

function StageActions() {
  const { mode, phase, history } = useStore()
  const { dispatch } = useSession()
  return <div className="stage-actions" role="group" aria-label="魔方操作">
    {mode === 'challenge' ?
      <Button variant={phase === 'solving' ? 'ghost' : 'default'} size="lg" data-role="start" disabled={phase === 'scrambling'} onClick={() => {
        if (phase === 'solving' && !confirm('放弃本局并重新打乱？')) return
        dispatch({ type: 'request-start' })
      }}>
        {phase === 'idle' || phase === 'inspection' ? <Play /> : <RotateCcw />}
        {{ idle: '开始挑战', scrambling: '正在打乱', inspection: '开始计时', solving: '重新开始', finished: '再来一局' }[phase]}
      </Button>
      : <>
        <IconButton label="撤销" title="撤销 (Ctrl + Z)" data-role="undo" disabled={!history.cursor}
          onClick={() => dispatch({ type: 'undo' })}><Undo2 /></IconButton>
        <IconButton label="重做" title="重做 (Ctrl + Shift + Z)" data-role="redo" disabled={history.cursor === history.moves.length}
          onClick={() => dispatch({ type: 'redo' })}><Redo2 /></IconButton>
        <div className="separator" />
        <Button variant="ghost" data-role="reset" title="重置 (Esc)" onClick={() => dispatch({ type: 'reset' })}>
          <RotateCcw />重置
        </Button>
        <Button data-role="scramble" title="打乱 (Space)" onClick={() => dispatch({ type: 'scramble' })}>
          <Shuffle />打乱<kbd>Space</kbd>
        </Button>
      </>}
  </div>
}

function Axes() {
  return <svg className="axes" aria-label="XYZ 坐标轴" role="img" viewBox="0 0 82 76">
    <g strokeLinecap="round" strokeWidth="2.5">
      <path stroke="var(--axis-y)" d="M41 44V16" />
      <path stroke="var(--axis-z)" d="M41 44 17 56" />
      <path stroke="var(--axis-x)" d="M41 44 67 55" />
    </g>
    <circle cx="41" cy="44" r="3.5" fill="var(--muted-foreground)" />
    <text x="41" y="12" fill="var(--axis-y)">Y</text>
    <text x="9" y="63" fill="var(--axis-z)">Z</text>
    <text x="74" y="62" fill="var(--axis-x)">X</text>
  </svg>
}

export function CubeStage({ expanded, onExpand }: { expanded: boolean; onExpand(value: boolean): void }) {
  const session = useSession()
  const { preferences, mode, busy, solved, puzzle, phase, history } = useStore()
  const canvas = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLDivElement>(null)
  const reverse = useRef<HTMLDivElement>(null)
  const orbit = useRef<FreeOrbit | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const challenge = mode === 'challenge'
  const free = mode === 'free'

  useLayoutEffect(() => {
    const { store, bus, challenge } = session
    let stage: Stage
    try {
      stage = new Stage(canvas.current!, primary.current!, reverse.current!, logo)
    } catch (error) {
      console.error('WebGL initialization failed', error)
      setUnavailable(true)
      return
    }
    const freeOrbit = new FreeOrbit(stage)
    orbit.current = freeOrbit
    store.mount(stage)
    const stopGestures = installCubeGestures(stage, freeOrbit, session)
    const debug = window as Window & { cubelab?: unknown }
    debug.cubelab = { stage, store, bus, challenge, freeOrbit }
    return () => {
      delete debug.cubelab
      orbit.current = null
      stopGestures()
      store.unmount()
      stage.dispose()
    }
  }, [session])

  useLayoutEffect(() => { orbit.current?.setEnabled(free) }, [free])

  useLayoutEffect(() => {
    if (!expanded) return
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onExpand(false)
      }
    }
    window.addEventListener('keydown', exit, true)
    return () => window.removeEventListener('keydown', exit, true)
  }, [expanded, onExpand])

  return <section aria-label={puzzle.meta.displayName + ' 魔方舞台'} className="stage"
    data-expanded={expanded} data-free={free} data-challenge={challenge} data-interactive={!challenge || phase === 'solving'}>
    <div className="main-frame" ref={primary} />
    <div className="reverse-view" hidden={!preferences.showBack || challenge} data-role="reverse">
      <div ref={reverse} className="reverse-frame" />
      <span>反向视角</span>
    </div>
    <div ref={canvas} className="viewport" role="img"
      aria-label={free ? '拖动色块转层，拖动空白处旋转视角，方向键调整，双指或滚轮缩放' : '白顶绿前标准视角，拖动色块转层'}
      tabIndex={free ? 0 : -1} onKeyDown={event => {
        if (!free) return
        const step = Math.PI / 12
        switch (event.key) {
          case 'ArrowUp': orbit.current?.rotate(0, -step); break
          case 'ArrowDown': orbit.current?.rotate(0, step); break
          case 'ArrowLeft': orbit.current?.rotate(-step, 0); break
          case 'ArrowRight': orbit.current?.rotate(step, 0); break
          default: return
        }
        event.preventDefault()
      }}>
      <div className="turn-surface" />
    </div>
    <div className="stage-info">
      <PuzzleSelect onSelect={() => canvas.current?.focus({ preventScroll: true })} />
      {!challenge && <span role="status" className="cube-status" data-solved={solved && !busy}>
        {busy ? '转动中' : solved ? '已还原' : '未还原'}
      </span>}
      {!challenge && !history.cursor && !busy && <span className="drag-hint">
        {free ? '拖动空白处调整视角' : '拖动色块即可转层'}
      </span>}
    </div>
    {challenge && <ChallengeClock />}
    {!challenge && !free && <Axes />}
    {free && <div className="camera-tools">
      <IconButton label="放大" onClick={() => orbit.current?.zoom(0.9)}><Plus /></IconButton>
      <IconButton label="恢复标准视角" onClick={() => orbit.current?.snapToStandard()}><Focus /></IconButton>
      <IconButton label="缩小" onClick={() => orbit.current?.zoom(1.1)}><Minus /></IconButton>
    </div>}
    {expanded && (!challenge || phase === 'solving') && <div className="focus-keys">
      <TouchKeys key={puzzle.meta.id} label="专注转动键" />
    </div>}
    <StageActions />
    <IconButton className="expand" label={expanded ? '退出专注模式' : '专注模式'} onClick={() => onExpand(!expanded)}>
      {expanded ? <Minimize /> : <Maximize />}
    </IconButton>
    {unavailable && <div role="alert" className="render-error">无法启动 3D 视图，请启用 WebGL 2 后刷新页面。</div>}
  </section>
}
