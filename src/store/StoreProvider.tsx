import { createContext, useContext, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createSession, type Session } from './session'
import { installKeyboard } from '../input/Keyboard'
import { sfx } from '../audio/Sfx'

const StoreContext = createContext<Session | null>(null)

export function useSession() {
  const session = useContext(StoreContext)
  if (!session) throw new Error('StoreProvider is missing')
  return session
}

export function useStore() {
  const session = useSession()
  return useSyncExternalStore(session.subscribe, session.getSnapshot)
}

// 只依赖单个稳定引用的面板无需在每次入队、出队时更新。
export function useStoreValue<K extends 'mode' | 'puzzle' | 'preferences' | 'phase'>(key: K) {
  const session = useSession()
  return useSyncExternalStore(session.subscribe, () => session.getSnapshot()[key])
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session] = useState(createSession)

  useLayoutEffect(() => {
    const { store, challenge, bus } = session
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => { store.reducedMotion = motion.matches }
    syncMotion()
    motion.addEventListener('change', syncMotion)
    challenge.setActive(store.mode === 'challenge')
    const stopKeyboard = installKeyboard(bus, {
      enabled: event => {
        if (document.querySelector('[role="dialog"], [role="menu"]')) return false
        if (store.mode !== 'challenge') return true
        const phase = challenge.getState()
        if (event.key === ' ') return phase === 'idle' || phase === 'finished' || phase === 'inspection'
        return phase === 'solving'
      },
      isChallengeMode: () => store.mode === 'challenge',
      getPuzzle: () => store.puzzle,
    })
    const events = new AbortController()
    const enableAudio = () => {
      sfx.enable()
      sfx.setMuted(session.getSnapshot().preferences.soundMuted)
      events.abort()
    }
    window.addEventListener('pointerdown', enableAudio, { signal: events.signal })
    window.addEventListener('keydown', enableAudio, { signal: events.signal })
    return () => {
      events.abort()
      stopKeyboard()
      challenge.setActive(false)
      motion.removeEventListener('change', syncMotion)
    }
  }, [session])

  return <StoreContext.Provider value={session}>{children}</StoreContext.Provider>
}
