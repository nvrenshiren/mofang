import { useLayoutEffect, useState } from 'react'
import type { Persisted } from '../store/persistence'

export function useAppearance(preference: Persisted['theme']) {
  const [media] = useState(() => matchMedia('(prefers-color-scheme: dark)'))
  const [systemDark, setSystemDark] = useState(media.matches)
  const dark = preference === 'system' ? systemDark : preference === 'dark'
  useLayoutEffect(() => {
    const sync = () => setSystemDark(media.matches)
    media.addEventListener('change', sync)
    sync()
    return () => media.removeEventListener('change', sync)
  }, [media])
  useLayoutEffect(() => {
    document.documentElement.dataset.shadcnTheme = dark ? 'dark' : 'light'
  }, [dark])
  return dark
}
