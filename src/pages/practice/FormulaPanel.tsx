import { BookOpen, ChevronDown, Play, SquareCode } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Button } from '../../components/shadcn/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '../../components/shadcn/dropdown-menu'
import { Textarea } from '../../components/shadcn/textarea'
import { SectionTitle } from '../../components/ui'
import { useSession, useStoreValue } from '../../store/StoreProvider'
import { examplesFor } from './examples'

export function FormulaPanel() {
  const puzzle = useStoreValue('puzzle')
  const { dispatch } = useSession()
  const [value, setValue] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const focusAfterSelect = useRef(false)
  const result = useMemo(() => puzzle.safeParse(value), [value, puzzle])
  const count = result.ok ? result.moves.length : 0
  const examples = examplesFor(puzzle.meta.id)
  function clear() {
    setValue('')
    field.current?.focus()
  }
  function run() {
    if (!result.ok) return
    if (result.moves.length) dispatch({ type: 'formula', moves: result.moves })
  }

  return <section className="panel formula-panel">
    <header className="panel-header">
      <SectionTitle icon={<SquareCode />}><label htmlFor="formula">公式输入</label></SectionTitle>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="example-trigger" aria-label="选择公式示例" data-role="examples">
            <BookOpen />公式示例<ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80" onCloseAutoFocus={event => {
          // 选中示例后继续编辑，取消时由 Radix 将焦点还给菜单按钮。
          if (!focusAfterSelect.current) return
          focusAfterSelect.current = false
          event.preventDefault()
          field.current?.focus()
        }}>
          {examples.map(({ label, formula }) =>
            <DropdownMenuItem key={label} textValue={label} className="flex-col gap-0.5"
              onSelect={() => {
                focusAfterSelect.current = true
                setValue(formula)
              }}>
              <span className="font-medium">{label}</span>
              <code className="text-[13px] leading-5 text-balance text-muted-foreground">{formula}</code>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
    <Textarea ref={field} id="formula" data-role="input" placeholder="输入公式，如 R U R' U'" spellCheck={false}
      autoComplete="off" autoCapitalize="off" rows={3} value={value} aria-invalid={!result.ok}
      aria-describedby="formula-status" onChange={event => setValue(event.target.value)}
      onKeyDown={event => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
          event.preventDefault()
          run()
        }
      }} />
    <div id="formula-status" className={result.ok ? 'text-muted-foreground' : 'text-destructive'}
      role="status" data-role="status">{!result.ok ? result.error : count ? '已解析 ' + count + ' 步' : ''}</div>
    <div className="formula-actions flex gap-3">
      <Button className="flex-1" data-role="run" title="执行公式 (Ctrl + Enter)" onClick={run} disabled={!count}>
        <Play size={16} fill="currentColor" />执行公式
      </Button>
      <Button data-role="clear" variant="outline" disabled={!value} onClick={clear}>清空</Button>
    </div>
  </section>
}
