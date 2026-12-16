import { Check, Copy, CopyX } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { IconButton } from './shadcn/button'

export function SectionTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <h2 className="section-title">{icon}{children}</h2>
}

export function Segments<T extends string>({ label, items, value, onChange }: {
  label: string
  items: readonly { value: T; label: string }[]
  value: T
  onChange(value: T): void
}) {
  return <div role="group" className="segments" aria-label={label}>
    {items.map(item =>
      <button type="button" key={item.value} aria-pressed={item.value === value}
        onClick={() => onChange(item.value)}>{item.label}</button>,
    )}
  </div>
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<'copied' | 'error' | null>(null)
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(null), 1800)
    return () => clearTimeout(timer)
  }, [status])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }
  return <div className="relative">
    <IconButton label={label} data-role="copy" disabled={!text} onClick={copy}>
      {status === 'copied' ? <Check /> : status === 'error' ? <CopyX /> : <Copy />}
    </IconButton>
    {status && <div role="status" className="absolute right-0 bottom-full z-10 rounded-md border bg-popover px-3 py-1.5 text-xs whitespace-nowrap shadow-sm">
      {status === 'copied' ? '已复制' : '复制失败，请手动选择文本'}
    </div>}
  </div>
}
