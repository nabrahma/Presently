import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface HeroLine {
  text: string
  light?: boolean
}

interface HeroProps {
  title: string
  lines?: HeroLine[]
  eyebrow?: ReactNode
  aside?: ReactNode
  action?: ReactNode
  children?: ReactNode
}

/** Page titles share a row with their stamp. Setup uses a multi-line heading. */
export function Hero({ title, lines, eyebrow, aside, action, children }: HeroProps) {
  return (
    <header className={cn('pt-2 pb-5 md:pt-0 md:pb-6', children && 'lg:flex lg:items-center lg:gap-12')}>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <div className="@container min-w-0 flex-1">
          {eyebrow && <p className="mb-2 truncate text-sm font-semibold text-snow-muted">{eyebrow}</p>}
          <h1
            aria-label={title}
            className={cn('poster', lines ? 'text-[min(11.5cqi,3.4rem)]' : 'text-[clamp(2.2rem,9.5vw,4.25rem)]')}
          >
            {lines
              ? lines.map(({ text, light }) => (
                  <span key={text} className="block" data-light={light || undefined}>
                    {text}{' '}
                  </span>
                ))
              : title}
          </h1>
        </div>
        {action}
        {aside}
      </div>
      {children}
    </header>
  )
}
