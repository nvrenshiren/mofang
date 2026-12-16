import { Crosshair, Orbit, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import { Preferences } from '../../components/Preferences'
import { useSession, useStoreValue } from '../../store/StoreProvider'
import logo from '../../theme/cubelab.svg'

const modes = [
  { id: 'training', name: '训练模式', icon: Crosshair },
  { id: 'free', name: '自由模式', icon: Orbit },
  { id: 'challenge', name: '计时挑战', icon: Trophy },
] as const

export default function PracticeLayout({ children, expanded }: { children: ReactNode; expanded: boolean }) {
  const mode = useStoreValue('mode')
  const { dispatch } = useSession()

  return <>
    <a hidden={expanded} className="skip-link" href="#practice">跳至练习区</a>
    <header className="top-bar" hidden={expanded}>
      <div className="bar-inner">
        <h1 className="wordmark"><img src={logo} width={34} height={37} alt="" />Cubelab<span>魔方实验室</span></h1>
        <nav aria-label="练习模式" data-role="mode-switch">
          {modes.map(({ id, name, icon: Icon }) => (
            <button type="button" key={id} data-mode={id} aria-pressed={mode === id}
              onClick={() => dispatch({ type: 'mode-change', mode: id })}>
              <Icon />{name}
            </button>
          ))}
        </nav>
        <Preferences />
      </div>
    </header>
    <main id="practice" className="workspace" tabIndex={-1}>{children}</main>
  </>
}
