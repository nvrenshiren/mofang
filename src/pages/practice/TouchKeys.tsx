import { useState } from 'react'
import { useSession, useStoreValue } from '../../store/StoreProvider'
import { Segments } from '../../components/ui'

export function TouchKeys({ label = '挑战转动键' }: { label?: string }) {
  const puzzle = useStoreValue('puzzle')
  const { dispatch } = useSession()
  const [suffix, setSuffix] = useState('')
  const [width, setWidth] = useState('1')
  const wide = puzzle.buttonGroups().filter(g => g.kind === 'wide')
  const widths = [...new Set(wide.map(group => group.depth))]
  const labels = width === '1' ? puzzle.keymap().map(binding => binding.faceLabel)
    : wide.filter(group => group.depth === Number(width)).map(group => group.buttons[0]!.label)

  return <div className="touch-keys" data-wide={widths.length > 0} role="group" aria-label={label}>
    {widths.length > 0 && <Segments label="转层宽度" items={[
      { value: '1', label: '常用' },
      ...widths.map(depth => ({ value: String(depth), label: depth === 2 ? '双层' : '三层' })),
    ]} value={width} onChange={setWidth} />}
    <Segments label="下一步转向" items={[
      { value: '', label: '顺时针' }, { value: "'", label: '逆时针' }, { value: '2', label: '180°' },
    ]} value={suffix} onChange={setSuffix} />
    <div>
      {labels.map(face => {
        const label = face + suffix
        return <button key={face} type="button" className="move-key" onClick={() => {
          const [move] = puzzle.parse(label)
          dispatch({ type: 'move', move, source: 'button' })
          setSuffix('')
        }}>{label}</button>
      })}
    </div>
  </div>
}
