import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/* -------------------------------------------------------------------------- */
/* Paper                                                                       */
/* -------------------------------------------------------------------------- */

export function Paper({ children }: { children: ReactNode }) {
  return <div className="paper pixel-panel px-5 py-6 md:p-7">{children}</div>
}

export function TabButton({
  label,
  onClick,
  children,
  tone = 'lime',
  wide = false
}: {
  label: string
  onClick: () => void
  children: ReactNode
  tone?: 'lime' | 'snow'
  wide?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={wide ? undefined : label}
      title={label}
      onClick={onClick}
      className={cn(
        'keycap flex h-11 items-center justify-center gap-1.5 text-night hover:brightness-95',
        wide ? 'px-2 min-[375px]:px-3 text-xs min-[375px]:text-[0.86rem] font-bold tracking-[-0.01em]' : 'w-11',
        tone === 'lime' ? 'bg-lime' : 'bg-snow'
      )}
    >
      {children}
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/* Figures                                                                     */
/* -------------------------------------------------------------------------- */

export type FigureTone = 'default' | 'good' | 'bad' | 'muted'

export interface StatItem {
  label: string
  value: string
  /** Unit after the figure: "classes", "%". */
  suffix?: string
  /** One more line under the figure, such as the subject it belongs to. */
  note?: string
  tone?: FigureTone
}

/** The caption and number sizes follow the available width of the row. */
export function StatRow({
  items,
  surface = 'paper',
  size = 'md',
  className
}: {
  items: StatItem[]
  surface?: 'paper' | 'night'
  size?: 'md' | 'lg'
  className?: string
}) {
  const night = surface === 'night'

  return (
    <div
      className={cn(
        '@container grid border-t pt-3.5',
        night ? 'border-snow/25' : 'border-line',
        items.length === 2 && 'grid-cols-2',
        items.length === 3 && 'grid-cols-3',
        items.length === 4 && 'grid-cols-4',
        className
      )}
    >
      {items.map((item, index) => (
        <div
          key={item.label}
          data-stat
          className={cn(
            'min-w-0',
            index > 0 && 'border-l',
            index > 0 && (items.length > 3 ? 'pl-2.5' : 'pl-3.5'),
            index < items.length - 1 && (items.length > 3 ? 'pr-1' : 'pr-2'),
            night ? 'border-snow/25' : 'border-line'
          )}
        >
          <p
            className={cn(
              'text-[clamp(0.68rem,3.6cqi,0.86rem)] leading-tight font-medium [overflow-wrap:anywhere]',
              night ? 'text-snow-muted' : 'text-ink-muted'
            )}
          >
            {item.label}
          </p>
          <p
            className={cn(
              'figure mt-2 flex flex-wrap items-baseline gap-1 [overflow-wrap:anywhere]',
              size === 'lg' ? 'text-[min(11cqi,2.8rem)]' : 'text-[min(10cqi,2.6rem)]',
              figureTone(item.tone ?? 'default', night)
            )}
          >
            {item.value}
            {item.suffix ? (
              <span
                className={cn(
                  'font-sans text-[max(0.7rem,0.42em)] font-medium tracking-normal',
                  night ? 'text-snow-muted' : 'text-ink-muted'
                )}
              >
                {item.suffix}
              </span>
            ) : null}
          </p>
          {item.note ? (
            <p
              className={cn(
                'mt-1.5 text-[0.72rem] [overflow-wrap:anywhere] font-semibold',
                night ? 'text-snow-faint' : 'text-ink-faint'
              )}
            >
              {item.note}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  )
}

/** Text colour for a figure on either surface. */
export function figureTone(tone: FigureTone, night = false): string {
  switch (tone) {
    case 'good':
      return night ? 'text-lime' : 'text-lime-deep'
    case 'bad':
      return night ? 'text-coral' : 'text-coral-deep'
    case 'muted':
      return night ? 'text-snow-faint' : 'text-ink-faint'
    default:
      return night ? 'text-snow' : 'text-ink'
  }
}

/* -------------------------------------------------------------------------- */
/* Lists                                                                       */
/* -------------------------------------------------------------------------- */

/** A row divided from its neighbours by a hairline. */
export function DataRow({
  className,
  children,
  onClick,
  bare = false
}: {
  className?: string
  children: ReactNode
  onClick?: () => void
  /** Drops the dividing rule so a caller can own the row's edges entirely. */
  bare?: boolean
}) {
  const base = cn(
    'flex w-full items-center gap-3 py-3.5 text-left',
    !bare && 'border-b border-line last:border-b-0'
  )

  if (!onClick) return <div className={cn(base, className)}>{children}</div>

  return (
    <button type="button" onClick={onClick} className={cn(base, 'active:opacity-60', className)}>
      {children}
    </button>
  )
}

/** A section's name, set heavy, with an optional trailing action. */
export function SectionHead({
  label,
  action,
  className
}: {
  label: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-1 flex items-end justify-between gap-3 border-b border-line pb-3', className)}>
      <h2 className="poster text-[1.35rem] md:text-[1.6rem]">{label}</h2>
      {action}
    </div>
  )
}

/** A text action for a section head: a compact button on paper. */
export function HeadAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="keycap inline-flex h-10 items-center gap-1.5 px-3.5 text-[0.78rem] font-semibold active:opacity-60"
    >
      {children}
    </button>
  )
}
