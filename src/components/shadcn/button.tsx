import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

const buttonVariants = cva(
  'button inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-45',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground enabled:hover:bg-primary-hover enabled:active:bg-primary-active',
        outline: 'border border-input bg-background shadow-xs enabled:hover:border-primary enabled:hover:text-primary',
        ghost: 'text-muted-foreground enabled:hover:bg-accent enabled:hover:text-accent-foreground',
        secondary: 'bg-secondary text-foreground enabled:hover:bg-accent enabled:hover:text-primary',
        link: 'text-link enabled:hover:text-link-hover enabled:hover:underline underline-offset-4',
      },
      size: {
        default: 'h-9 px-4',
        lg: 'h-10 px-5',
        sm: 'h-8 px-2.5',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button type="button" className={buttonVariants({ variant, size, className })} {...props} />
}

export function IconButton({ label, ...props }: ButtonProps & { label: string }) {
  return <Button size="icon" variant="ghost" title={label} aria-label={label} {...props} />
}
