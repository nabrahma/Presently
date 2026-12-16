import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/**
 * One option of a set, as a pill. The chosen one lights up as a panel of dots
 * and its label turns to pixels, the same as every selection in the app.
 *
 * `mode="radio"` for one-of-many (inside a `role="radiogroup"`), `"toggle"`
 * for options that switch on and off independently.
 */
export function Choice({
  selected,
  onSelect,
  children,
  label,
  mode = 'radio',
  size = 'md',
  className
}: {
  selected: boolean
  onSelect: () => void
  children: ReactNode
  /** An accessible name, when the visible text is abbreviated. */
  label?: string
  mode?: 'radio' | 'toggle'
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <button
      type="button"
      role={mode === 'radio' ? 'radio' : undefined}
      aria-checked={mode === 'radio' ? selected : undefined}
      aria-pressed={mode === 'toggle' ? selected : undefined}
      aria-label={label}
      onClick={onSelect}
      className={cn(
        'relative shrink-0 rounded-full border-[1.5px] font-semibold transition-[border-color,scale] duration-150 active:scale-[0.97]',
        size === 'sm' ? 'h-9 px-3 text-[0.8125rem]' : 'h-11 px-4 text-[0.875rem]',
        selected ? 'border-transparent text-night' : 'border-line text-ink hover:border-ink',
        className
      )}
    >
      {selected ? <span aria-hidden className="led-fill absolute inset-0 rounded-full bg-lime" /> : null}
      <span className={cn('relative', selected && 'pixel-label')}>{children}</span>
    </button>
  )
}
