import * as Menu from '@radix-ui/react-dropdown-menu'
import type { ComponentProps } from 'react'

export const DropdownMenu = Menu.Root
export const DropdownMenuTrigger = Menu.Trigger

export function DropdownMenuContent({
  className = '', sideOffset = 4, collisionPadding = 8, ...props
}: ComponentProps<typeof Menu.Content>) {
  return <Menu.Portal>
    <Menu.Content
      data-slot="dropdown-menu-content"
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={`z-50 max-h-(--radix-dropdown-menu-content-available-height) max-w-(--radix-dropdown-menu-content-available-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-y-auto overscroll-contain rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none ${className}`}
      {...props}
    />
  </Menu.Portal>
}

export function DropdownMenuItem({ className = '', ...props }: ComponentProps<typeof Menu.Item>) {
  return <Menu.Item
    data-slot="dropdown-menu-item"
    className={`flex cursor-pointer rounded-sm px-2.5 py-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 ${className}`}
    {...props}
  />
}
