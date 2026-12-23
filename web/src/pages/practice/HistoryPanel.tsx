import { History, Shuffle, Trash2 } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { IconButton } from '../../components/shadcn/button'
import { CopyButton, SectionTitle } from '../../components/ui'
import { useSession, useStore } from '../../store/StoreProvider'

export function HistoryPanel() {
  const { puzzle, history, logStart, scramble, mode, phase } = useStore()
  const { dispatch } = useSession()
  const moves = history.moves.slice(logStart, history.cursor)
  const entries = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (entries.current) entries.current.scrollTop = entries.current.scrollHeight
  }, [history])
  const showScramble = scramble.length > 0 && (mode !== 'challenge' || phase === 'finished')
  const text = showScramble ? puzzle.formatMoves(scramble) : ''

  return <section className="panel history-panel">
    {showScramble && <div className="scramble-line">
      <strong><Shuffle size={16} />当前打乱</strong>
      <div data-role="formula" tabIndex={0}>{text}</div>
      <CopyButton text={text} label="复制打乱公式" />
    </div>}
    <header className="panel-header">
      <SectionTitle icon={<History />}>操作记录<span className="count" data-role="count">{moves.length} 步</span></SectionTitle>
      <div className="flex items-center gap-1">
        <CopyButton text={puzzle.formatMoves(moves)} label="复制操作记录" />
        <IconButton label="清空操作记录" data-role="clear" disabled={!moves.length}
          onClick={() => dispatch({ type: 'clear-log' })}><Trash2 /></IconButton>
      </div>
    </header>
    <div className="entries" ref={entries} data-role="entries">
      {moves.length ? moves.map((move, index) => <span key={index}>{puzzle.format(move)}</span>)
        : <p>转动魔方后，操作步骤将显示在这里</p>}
    </div>
  </section>
}
