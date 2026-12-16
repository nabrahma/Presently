import { type ReactNode } from 'react'
import { cn } from '../lib/cn'

export type StampTone = 'lime' | 'violet' | 'coral' | 'amber' | 'snow'

const TONE: Record<StampTone, string> = {
  lime: 'bg-lime text-night',
  violet: 'bg-violet text-night',
  coral: 'bg-coral text-night',
  amber: 'bg-amber text-night',
  snow: 'bg-snow text-night'
}

/** Decorative label with a stepped outline and a checkered edge. */
export function Stamp({
  text,
  icon,
  tone = 'lime',
  size = 104,
  wideIcon = false,
  className
}: {
  text: string
  icon: ReactNode
  tone?: StampTone
  size?: number
  wideIcon?: boolean
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={cn('pixel-panel relative shrink-0 bg-night p-1', className)}
      style={{ width: size, height: size }}
    >
      <span className={cn('pixel-card flex size-full flex-col items-center justify-center gap-1', TONE[tone])}>
        <span
          className={cn(
            'grid place-items-center [&>svg]:size-full',
            wideIcon ? '@container h-[38%] w-[80%]' : 'w-[40%]'
          )}
        >
          {icon}
        </span>
        <span className="font-poster uppercase leading-none" style={{ fontSize: size * 0.17 }}>
          {text}
        </span>
        <span className="h-2 w-[70%] bg-[conic-gradient(currentColor_25%,transparent_0_50%,currentColor_0_75%,transparent_0)] bg-size-[8px_8px]" />
      </span>
    </div>
  )
}
