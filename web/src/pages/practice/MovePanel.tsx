import { CircleHelp, Layers3 } from 'lucide-react'
import { memo, useEffect, useMemo, useState } from 'react'
import { IconButton } from '../../components/shadcn/button'
import { Modal } from '../../components/shadcn/dialog'
import { SectionTitle, Segments } from '../../components/ui'
import type { ButtonGroup } from '../../domain/puzzles/Puzzle'
import { useSession, useStoreValue } from '../../store/StoreProvider'

const names: Record<string, string> = {
  R: '右面', L: '左面', U: '顶面', D: '底面', F: '前面', B: '后面',
  M: '中列', E: '中行', S: '中片', x: 'X 轴', y: 'Y 轴', z: 'Z 轴',
}
const sections = [
  { value: 'face', label: '外层' },
  { value: 'slice', label: '中层' },
  { value: 'wide2', label: '双层' },
  { value: 'wide3', label: '三层' },
  { value: 'rotation', label: '整体' },
]

function sectionOf(group: ButtonGroup) {
  return group.kind === 'wide' ? 'wide' + group.depth : group.kind
}

// 正、右、顶三面使用相同的局部格点，以转动轴对应的坐标标出所选层。
const LayerIcon = memo(function LayerIcon({ face, depth }: { face: string; depth: number }) {
  const n = 'xyz'.includes(face) ? 3 : depth > 1 ? depth + 1 : 3
  const axis = 'RLMx'.includes(face) ? 0 : 'UDEy'.includes(face) ? 1 : 2
  const planes = [
    { transform: 'matrix(1 .52 0 1.14 2 10)', coords: (u: number, v: number) => [u, n - v - 1, n - 1] },
    { transform: 'matrix(1 -.52 0 1.14 16 17.28)', coords: (u: number, v: number) => [n - 1, n - v - 1, n - u - 1] },
    { transform: 'matrix(1 .52 -1 .52 16 2.72)', coords: (u: number, v: number) => [u, n - 1, v] },
  ]
  return <svg aria-hidden="true" className="layer-icon" data-side={face} viewBox="0 0 32 36">
    {planes.map(({ transform, coords }) =>
      <g key={transform} transform={transform}>
        {Array.from({ length: n * n }, (_, i) => {
          const u = i % n
          const v = Math.floor(i / n)
          const coord = coords(u, v)[axis]!
          const active = 'MES'.includes(face) ? coord === 1 : 'LDB'.includes(face) ? coord < depth : coord >= n - depth
          return <rect key={i} x={14 * u / n} y={14 * v / n} width={14 / n} height={14 / n} rx=".55"
            fill={active ? 'var(--layer)' : 'var(--diagram)'} />
        })}
      </g>,
    )}
  </svg>
})

function NotationHelp() {
  return <Modal title="WCA 转动记号" description="以正对所选面的方向判断顺时针和逆时针。"
    trigger={<IconButton label="转动记号说明" size="icon-sm"><CircleHelp /></IconButton>}>
    <dl className="notation">
      <dt>R</dt><dd>右面顺时针转动 90°</dd>
      <dt>R'</dt><dd>右面逆时针转动 90°</dd>
      <dt>R2</dt><dd>右面转动 180°</dd>
      <dt>Rw / 3Rw</dt><dd>从右侧同时转动两层或三层</dd>
      <dt>M E S</dt><dd>中间层，转向分别与 L、D、F 一致</dd>
      <dt>x y z</dt><dd>整体旋转，转向分别与 R、U、F 一致</dd>
    </dl>
  </Modal>
}

export function MovePanel() {
  const puzzle = useStoreValue('puzzle')
  const { bus, dispatch } = useSession()
  const [section, setSection] = useState('face')
  const [flash, setFlash] = useState('')
  const groups = useMemo(() => puzzle.buttonGroups(), [puzzle])
  const tabs = sections.filter(item => groups.some(g => sectionOf(g) === item.value))
  const rows = groups.filter(group => sectionOf(group) === section)
  const order = 'RLUDFBMESxyz'
  rows.sort((a, b) => order.indexOf(a.buttons[0]!.face) - order.indexOf(b.buttons[0]!.face))

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    const unsubscribe = bus.subscribe(action => {
      if (action.type !== 'flash-button') return
      setFlash(action.faceLabel)
      clearTimeout(timeout)
      timeout = setTimeout(() => setFlash(''), 220)
    })
    return () => { unsubscribe(); clearTimeout(timeout) }
  }, [bus])

  function turn(label: string) {
    const result = puzzle.safeParse(label)
    if (!result.ok || !result.moves.length) return
    dispatch({ type: 'flash-button', faceLabel: label })
    dispatch({ type: 'move', move: result.moves[0], source: 'button' })
  }

  return <section className="panel move-panel" aria-label="WCA 转动面板" data-role="wca">
    <header className="panel-header">
      <SectionTitle icon={<Layers3 />}>转动面板</SectionTitle>
      <NotationHelp />
    </header>
    <Segments label="选择转动层" items={tabs} value={section} onChange={setSection} />
    <div className="move-list" data-role="groups">
      {rows.map(group => {
        const face = group.buttons[0]!.face
        return <div key={group.label} className="move-row">
          <div className="move-label">
            <LayerIcon face={face} depth={group.kind === 'rotation' ? 3 : group.depth} />
            {names[face]}
          </div>
          {group.buttons.map(({ label, amount, key }) => (
            <button key={label} type="button" className="move-key" data-label={label} data-amount={amount}
              data-face={face} data-flash={flash === label}
              title={key ? '快捷键 ' + key.toUpperCase() : label} onClick={() => turn(label)}>
              {label}
            </button>
          ))}
        </div>
      })}
    </div>
    {rows.length < 6 && <p className="text-sm leading-6 text-muted-foreground">
      {section === 'slice' ? 'M、E、S 分别沿左面、底面、前面的方向转动中层。' : 'x、y、z 分别沿右面、顶面、前面的方向旋转整个魔方。'}
    </p>}
  </section>
}
