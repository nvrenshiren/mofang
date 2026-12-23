import { lazy, Suspense } from 'react'
import { Keyboard, Moon, Settings, Sun, Volume2, VolumeX } from 'lucide-react'
import { useSession, useStoreValue } from '../store/StoreProvider'
import { useAppearance } from '../theme/useAppearance'
import { Button, IconButton } from './shadcn/button'
import { Modal } from './shadcn/dialog'
import { Segments } from './ui'

const Account = WEB_ACCOUNT ? lazy(() => import('./Account')) : null

function Shortcuts() {
  const puzzle = useStoreValue('puzzle')
  const mode = useStoreValue('mode')
  const challenge = mode === 'challenge'
  const keys = [
    ['Shift + 转动键', '逆时针转动'],
    ['Alt + 转动键', '转动 180°'],
    ...[2, 3].filter(width => puzzle.buttonGroups().some(g => g.kind === 'wide' && g.depth === width))
      .map(width => ['按住 ' + width + ' + 面转键', '转动外侧 ' + width + ' 层']),
    ['Space', challenge ? '开始挑战或结束观察' : '打乱魔方'],
    ...challenge ? [] : [
      ['Ctrl + Z', '撤销'], ['Ctrl + Shift + Z', '重做'], ['Esc', '重置魔方'], ['Ctrl + Enter', '执行输入的公式'],
    ],
  ]
  return <Modal title="快捷键" description={puzzle.meta.displayName + ' 魔方 · 对着要转动的面看，默认顺时针转动 90°。'}
    trigger={<Button variant="ghost" data-role="kbd" className="shortcuts" aria-label="快捷键"><Keyboard /><span>快捷键</span></Button>}>
    <div className="grid grid-cols-3 gap-2">
      {puzzle.keymap().map(({ key, faceLabel }) => <div key={key} className="flex items-center gap-3 rounded-md bg-secondary p-2 font-mono">
        <kbd>{key.toUpperCase()}</kbd>{faceLabel}
      </div>)}
    </div>
    <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-3 text-sm">
      {keys.map(([key, action]) => <div className="contents" key={key}>
        <dt className="font-mono">{key}</dt><dd className="text-muted-foreground">{action}</dd>
      </div>)}
    </dl>
    <p className="mt-4 text-sm text-muted-foreground">沿色块所在的行或列拖动即可转层。拖动正中层可单独转动它，其余内层会连同较近的外层一起转动。自由模式下可在空白处拖动视角。</p>
    {challenge && <p className="mt-4 text-sm text-muted-foreground">观察期间不能转动，挑战中不能撤销或重置。</p>}
  </Modal>
}

export function Preferences() {
  const { theme, soundMuted, showBack } = useStoreValue('preferences')
  const mode = useStoreValue('mode')
  const { configure } = useSession()
  const dark = useAppearance(theme)
  const challenge = mode === 'challenge'

  return <div className="preferences">
    <Shortcuts />
    <div className="separator" />
    <IconButton className="sound-control" label={soundMuted ? '开启音效' : '关闭音效'} onClick={() => configure({ soundMuted: !soundMuted })}>
      {soundMuted ? <VolumeX /> : <Volume2 />}
    </IconButton>
    <IconButton label={dark ? '切换到浅色主题' : '切换到深色主题'} onClick={() => configure({ theme: dark ? 'light' : 'dark' })}>
      {dark ? <Sun /> : <Moon />}
    </IconButton>
    <Modal title="练习设置" description="外观与练习偏好保存在当前浏览器。"
      trigger={<IconButton label="设置" data-role="settings"><Settings /></IconButton>}>
      <h3 className="mb-2 text-sm font-medium">界面主题</h3>
      <Segments label="界面主题" value={theme} items={[
        { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }, { value: 'system', label: '跟随系统' },
      ]} onChange={theme => configure({ theme })} />
      <div className="mt-5 divide-y border-t text-sm">
        <label className="flex items-center justify-between py-4">转动和计时音效
          <input className="switch" type="checkbox" data-role="sound" checked={!soundMuted}
            onChange={event => configure({ soundMuted: !event.target.checked })} />
        </label>
        <label className="flex items-center justify-between py-4">显示反向视角
          <input className="switch" type="checkbox" data-role="unfold" disabled={challenge} checked={!challenge && showBack}
            onChange={event => configure({ showBack: event.target.checked })} />
        </label>
        {challenge && <p className="pt-4 text-muted-foreground">挑战模式会暂时关闭反向视角。</p>}
      </div>
      {Account && <Suspense fallback={null}><Account /></Suspense>}
    </Modal>
  </div>
}
