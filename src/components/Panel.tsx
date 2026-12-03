import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/* -------------------------------------------------------------------------- */
/* Paper                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * The white sheet the work happens on, rising out of the night canvas.
 *
 * `tab` puts a black notch in the top-right corner, holding the sheet's main
 * action, so the action reads as part of the canvas cutting into the paper
 * rather than a button floating on it.
 */
export function Paper({
  children,
  tab,
  className,
  bodyClassName
}: {
  children: ReactNode
  tab?: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <div className={cn('paper relative rounded-paper', className)}>
      {tab ? <PaperTab>{tab}</PaperTab> : null}
      <div className={cn('px-5 pt-6 pb-6 md:px-7 md:pt-7 md:pb-7', bodyClassName)}>{children}</div>
    </div>
  )
}

/** Radius of the curves where the notch meets the paper, in pixels. */
const NOTCH = 22

/**
 * The notch. Its own bottom-left corner is rounded, and two small squares
 * shaded with a radial gradient round the paper's corners where they meet it,
 * so the edge flows instead of stepping.
 */
function PaperTab({ children }: { children: ReactNode }) {
  const corner = {
    width: NOTCH,
    height: NOTCH,
    background: `radial-gradient(circle at 0 100%, var(--color-paper) ${NOTCH - 0.5}px, var(--color-night) ${NOTCH}px)`
  }

  return (
    <div className="absolute top-0 right-0 z-10 flex items-center gap-1.5 rounded-bl-[1.6rem] bg-night pt-0 pr-0 pb-2.5 pl-2.5">
      <span aria-hidden className="absolute top-0" style={{ ...corner, left: -NOTCH }} />
      <span aria-hidden className="absolute right-0" style={{ ...corner, top: '100%' }} />
      {children}
    </div>
  )
}

/**
 * A button for the notch: lime when it is the action, white otherwise. Round
 * around an icon; a pill when it carries words.
 */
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
  /** Holds words rather than an icon, so it grows into a pill. */
  wide?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={wide ? undefined : label}
      title={label}
      onClick={onClick}
      className={cn(
        'flex h-11 items-center justify-center gap-1.5 rounded-full text-night transition-transform active:scale-95',
        wide ? 'px-4 text-[0.86rem] font-bold tracking-[-0.01em]' : 'w-11',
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
  /** Light italic unit after the figure: "classes", "%". */
  suffix?: string
  /** One more line under the figure, such as the subject it belongs to. */
  note?: string
  tone?: FigureTone
}

/**
 * Figures in a row, each under an italic caption, split by hairlines. The
 * shape of the stat strip in the look this is drawn from.
 */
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
        'grid border-t pt-3.5',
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
          <p className={cn('truncate text-[0.8rem] italic', night ? 'text-snow-muted' : 'text-ink-muted')}>
            {item.label}
          </p>
          <p
            className={cn(
              'figure mt-2 flex items-baseline gap-1',
              size === 'lg' ? 'text-[2.35rem]' : 'text-[1.85rem]',
              figureTone(item.tone ?? 'default', night)
            )}
          >
            {item.value}
            {item.suffix ? (
              <span
                className={cn(
                  'text-[0.42em] font-normal tracking-normal italic',
                  night ? 'text-snow-muted' : 'text-ink-muted'
                )}
              >
                {item.suffix}
              </span>
            ) : null}
          </p>
          {item.note ? (
            <p className={cn('mt-1.5 truncate text-[0.72rem] font-semibold', night ? 'text-snow-faint' : 'text-ink-faint')}>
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
      <h2 className="text-[1.3rem] leading-none font-extrabold tracking-[-0.03em]">{label}</h2>
      {action}
    </div>
  )
}

/** A text action for a section head: a small pill on paper. */
export function HeadAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-3.5 text-[0.78rem] font-semibold active:opacity-60"
    >
      {children}
    </button>
  )
}
