import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Drawer } from 'vaul'
import { X } from './Icons'
import { useDesktop } from '../lib/useMediaQuery'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}

/**
 * The app's only modal surface, in the shape the device expects.
 *
 * On a phone it is a Vaul drawer that drags and flicks away. With a pointer it
 * is a centred dialog, because a panel sliding up from the bottom edge of a
 * wide display is a phone gesture wearing the wrong clothes — and there is
 * nothing to drag it with.
 *
 * Both sit on Radix Dialog, so focus trapping, Escape, focus restore and
 * scroll locking behave identically either way.
 */
export function Sheet({ open, onClose, title, description, children, footer }: SheetProps) {
  const desktop = useDesktop()

  const onOpenChange = (next: boolean) => {
    if (!next) onClose()
  }

  const body = (
    <>
      <div className="scroll-region min-h-0 flex-1 px-5 pb-6 md:px-7">{children}</div>
      {footer ? (
        <div
          className="shrink-0 border-t border-line px-5 pt-4 md:px-7"
          style={{ paddingBottom: 'max(1rem, var(--safe-bottom))' }}
        >
          {footer}
        </div>
      ) : (
        <div aria-hidden style={{ height: 'var(--safe-bottom)' }} />
      )}
    </>
  )

  if (desktop) {
    return (
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay
            className="fixed inset-0 z-40 bg-black/75 backdrop-blur-[3px]
                       data-[state=open]:animate-[overlay-in_.15s_ease-out]"
          />
          <Dialog.Content
            className="paper fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[min(34rem,calc(100vw-3rem))]
                       -translate-x-1/2 -translate-y-1/2 flex-col panel outline-none
                       data-[state=open]:animate-[dialog-in_.22s_cubic-bezier(0.23,1,0.32,1)]"
          >
            <div className="flex items-start justify-between gap-4 px-7 pt-6 pb-4">
              <div className="min-w-0">
                <Dialog.Title className="poster text-[1.5rem] [overflow-wrap:anywhere]">{title}</Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-2 text-[0.875rem] text-ink-muted">
                    {description}
                  </Dialog.Description>
                ) : (
                  <Dialog.Description className="sr-only">{title}</Dialog.Description>
                )}
              </div>
              <Dialog.Close
                aria-label={`Close ${title}`}
                className="-mr-1.5 grid size-10 shrink-0 place-items-center rounded-full bg-mist
                           text-ink transition-colors hover:bg-ink hover:text-snow"
              >
                <X size={17} />
              </Dialog.Close>
            </div>
            {body}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    )
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} dismissible repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/75 backdrop-blur-[3px]" />

        <Drawer.Content
          className="paper fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[30rem]
                     flex-col sheet-surface outline-none"
        >
          {/* The grab handle is the affordance that says "this drags". */}
          <div aria-hidden className="mx-auto mt-3 h-1.5 w-11 shrink-0 rounded-full bg-line-strong" />

          <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-4">
            <div className="min-w-0">
              <Drawer.Title className="poster text-[1.5rem] [overflow-wrap:anywhere]">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-2 text-[0.875rem] text-ink-muted">
                  {description}
                </Drawer.Description>
              ) : (
                <Drawer.Description className="sr-only">{title}</Drawer.Description>
              )}
            </div>
            <Drawer.Close
              aria-label={`Close ${title}`}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-mist text-ink"
            >
              <X size={17} />
            </Drawer.Close>
          </div>

          {body}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
