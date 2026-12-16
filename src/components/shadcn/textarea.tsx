import type { ComponentProps } from 'react'

export function Textarea(props: ComponentProps<'textarea'>) {
  return <textarea
    className="min-h-16 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-ring aria-invalid:border-destructive md:text-sm"
    {...props}
  />
}
