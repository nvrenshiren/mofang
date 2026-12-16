import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconButton } from './button'

interface Props {
  trigger: ReactNode
  title: string
  description: string
  children: ReactNode
}

export function Modal({ trigger, title, description, children }: Props) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="dialog fixed top-1/2 left-1/2 z-50 max-h-[88dvh] w-[min(460px,calc(100%-2rem))] -translate-1/2 overflow-auto rounded-xl border bg-popover p-6 shadow-xl">
          <header className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label="关闭" data-role="close"><X /></IconButton>
            </Dialog.Close>
          </header>
          <Dialog.Description className="mt-1 mb-5 text-sm text-muted-foreground">{description}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export const ModalClose = Dialog.Close
