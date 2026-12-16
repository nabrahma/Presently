import { useId } from 'react'
import type { AttendanceStats } from '../lib/attendanceMath'
import { cn } from '../lib/cn'
import { finalPercentage, type Forecast } from '../lib/forecast'
import { Odometer } from './Odometer'

/**
 * "If I skip this many of what's left, where do I finish?"
 *
 * The margin answers the question for the best case. Students plan around
 * specific weeks instead: a trip, a fest, exams in another subject. This lets
 * them spend skips and watch the final figure, before they spend them for real.
 *
 * A native range input underneath, so keys, screen readers and switch access
 * all work without anything custom.
 */
export function WhatIf({
  stats,
  outlook,
  skips,
  onChange
}: {
  stats: AttendanceStats
  outlook: Forecast
  skips: number
  onChange: (skips: number) => void
}) {
  const id = useId()
  const { remaining, target, canSkip } = outlook
  if (remaining === 0) return null

  const final = finalPercentage(stats, remaining, skips)
  const safe = final !== null && (canSkip === null ? false : skips <= canSkip)
  const over = canSkip === null ? skips : skips - canSkip
  const fill = (skips / remaining) * 100
  const mark = canSkip === null ? 0 : (canSkip / remaining) * 100

  const presets: [string, number][] = [
    ['None', 0],
    ...(canSkip !== null && canSkip > 0 && canSkip < remaining ? ([['Most I can', canSkip]] as [string, number][]) : []),
    ['All', remaining]
  ]

  return (
    <section aria-labelledby={`${id}-title`} className="pixel-panel bg-night-raised px-4 py-5 md:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-title`} className="text-[1.15rem] font-extrabold tracking-[-0.02em]">
          What if I skip…
        </h2>
        <p className="text-[0.85rem] font-semibold text-snow-muted tabular-nums">
          {skips} of {remaining} left
        </p>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <p className="text-[0.85rem] leading-snug text-snow-muted">
          You would finish at
          <span
            className={cn(
              'figure mt-1 flex items-baseline text-[3.4rem] transition-colors duration-200',
              safe ? 'text-lime' : 'text-coral'
            )}
          >
            <Odometer value={final === null ? '–' : String(final)} />
            <span className="ml-1 text-[0.45em]">%</span>
          </span>
        </p>
        <p
          className={cn(
            'mb-2 max-w-[11rem] text-right text-[0.82rem] leading-snug font-semibold',
            safe ? 'text-lime' : 'text-coral'
          )}
          aria-live="polite"
        >
          {canSkip === null
            ? `${target}% is out of reach. Every class you attend still lifts the final figure.`
            : safe
              ? `Still at ${target}% or above.`
              : `Below ${target}%. That is ${over} ${over === 1 ? 'skip' : 'skips'} too many.`}
        </p>
      </div>

      <div className="relative mt-5">
        {/* Where the margin runs out: past this tick, skips cost the target. */}
        {canSkip !== null && canSkip < remaining ? (
          <span
            aria-hidden
            className="absolute -top-1.5 h-6 w-[2px] bg-snow/60"
            style={{ left: `calc(${mark}% + ${(0.5 - mark / 100) * 1.5}rem - 1px)` }}
          />
        ) : null}
        <input
          id={id}
          type="range"
          min={0}
          max={remaining}
          step={1}
          value={skips}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-labelledby={`${id}-title`}
          aria-valuetext={`${skips} of ${remaining} classes skipped, finishing at ${final ?? 0}%`}
          className={cn('what-if-range w-full', safe ? 'is-safe' : 'is-over')}
          style={{ '--fill': `${fill}%` } as React.CSSProperties}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {presets.map(([label, value]) => (
          <button
            key={label}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={skips === value}
            className={cn(
              'h-9 border-2 px-3 text-[0.78rem] font-bold transition-colors duration-150',
              skips === value
                ? 'border-snow bg-snow text-night'
                : 'border-night-line text-snow-muted hover:border-snow-faint hover:text-snow'
            )}
          >
            {label}
            {label === 'Most I can' ? ` (${value})` : ''}
          </button>
        ))}
      </div>
    </section>
  )
}
