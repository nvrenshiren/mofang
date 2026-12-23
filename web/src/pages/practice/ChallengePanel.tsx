import { Timer, Trash2, Trophy } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { effectiveMs, formatMs, type Penalty } from '../../challenge/Times'
import { IconButton } from '../../components/shadcn/button'
import { TouchKeys } from './TouchKeys'
import { SectionTitle } from '../../components/ui'
import { useSession, useStore } from '../../store/StoreProvider'

const phases = {
  idle: '准备挑战', scrambling: '正在打乱', inspection: '观察倒计时', solving: '正在计时', finished: '还原完成',
}

export function ChallengeClock() {
  const { challenge } = useSession()
  const { phase } = useStore()
  const [time, setTime] = useState(0)
  useLayoutEffect(() => {
    if (phase !== 'inspection' && phase !== 'solving') return
    let frame: number
    function refresh() {
      setTime(challenge.getTimeMs())
      frame = requestAnimationFrame(refresh)
    }
    refresh()
    return () => cancelAnimationFrame(frame)
  }, [phase, challenge])
  const ms = phase === 'solving' || phase === 'inspection' ? time : challenge.getTimeMs()
  return <div className="challenge-clock">
    <span data-role="phase" role="status">{phases[phase]}</span>
    <strong role="timer" data-role="time" className={phase === 'inspection' && ms < 3000 ? 'text-destructive' : ''}>
      {phase === 'scrambling' ? '···' : formatMs(ms)}
    </strong>
  </div>
}

export function ChallengePanel() {
  const { times, phase } = useStore()
  const best = times.best()
  const metrics = [
    { name: '最佳', id: 'best', value: best ? effectiveMs(best.record) : null },
    { name: 'Ao5', id: 'ao5', value: times.ao5() },
    { name: 'Ao12', id: 'ao12', value: times.ao12() },
  ]
  return <aside className="panel challenge-panel">
    {phase === 'solving' && <TouchKeys />}
    <SectionTitle icon={<Trophy />}>挑战成绩</SectionTitle>
    <dl className="metrics">
      {metrics.map(({ name, id, value }) => <div key={id}>
        <dt>{name}</dt><dd data-role={id}>{value === null ? '—' : formatMs(value)}</dd>
      </div>)}
    </dl>
    <header className="panel-header">
      <h3 className="font-medium">最近 {times.records.length} 局</h3>
      <IconButton label="清空本阶成绩" disabled={!times.records.length} onClick={() => {
        if (confirm('确定清空当前阶数的所有挑战成绩？此操作无法撤销。')) times.clear()
      }}><Trash2 /></IconButton>
    </header>
    <div data-role="recent" className="min-h-0 overflow-auto">
      {times.records.length ? [...times.records].reverse().map((record, i) => {
        const index = times.records.length - 1 - i
        const label = '第 ' + (index + 1) + ' 局'
        return <div key={record.at} className="result-row">
          <span>{index + 1}.</span>
          <strong className={best?.index === index ? 'text-primary' : ''}>{formatMs(effectiveMs(record))}</strong>
          <select value={record.penalty} aria-label={label + '罚时'} onChange={e => times.setPenalty(index, e.target.value as Penalty)}>
            <option value="ok">正常</option><option value="plus2">+2</option><option value="dnf">DNF</option>
          </select>
          <IconButton label={'删除' + label} onClick={() => { if (confirm('删除' + label + '成绩？')) times.remove(index) }}>
            <Trash2 />
          </IconButton>
        </div>
      }) : <div className="no-times"><Timer />还没有挑战记录</div>}
    </div>
    <div className="challenge-notes">
      <h3>计时规则</h3>
      <p>打乱后观察 15 秒，也可以点「开始计时」提前结束观察。拖动色块转层，还原后自动停表。</p>
      <p className="touch-hint">计时期间也可用屏幕转动键。</p>
      <p>每个阶数保留最近 100 局。Ao5 和 Ao12 分别取最近 5 局和 12 局，去掉最快与最慢成绩后计算平均值。</p>
    </div>
  </aside>
}
