import { useId } from 'react'
import type { AttendanceStats } from '../lib/attendanceMath'
import { cn } from '../lib/cn'
import { finalPercentage, type Forecast } from '../lib/forecast'
import { Odometer } from './Odometer'
import { Halftone } from './Pixel'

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
    ...(canSkip !== null && canSkip > 0 && canSkip < remaining ? ([['Max', canSkip]] as [string, number][]) : []),
    ['All', remaining]
  ]

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="panel grain relative isolate overflow-hidden bg-night-raised px-4 py-4 md:px-6 md:py-5"
    >
      <Halftone
        color={`color-mix(in srgb, ${safe ? 'var(--color-lime)' : 'var(--color-coral)'} 40%, transparent)`}
        className="top-[58%] left-[52%]"
        style={{ '--hx': '70%', '--hy': '45%' } as React.CSSProperties}
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-title`} className="poster text-[1.375rem] md:text-[1.5rem]">
          What if I skip…
        </h2>
        <p className="mono-label text-snow-faint">
          Skipping {skips} of {remaining}
        </p>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <p className="text-[0.875rem] leading-snug text-snow-muted">
          You'd finish at
          <span
            className={cn(
              'figure mt-1.5 flex items-baseline text-[4.2rem] transition-colors duration-200',
              safe ? 'text-lime' : 'text-coral'
            )}
          >
            <Odometer value={final === null ? '–' : String(final)} />
            <span className="ml-1 text-[0.45em]">%</span>
          </span>
        </p>
        <p
          className={cn(
            'mb-2 max-w-[11rem] text-right text-[0.8125rem] leading-snug font-semibold',
            safe ? 'text-lime' : 'text-coral'
          )}
          aria-live="polite"
        >
          {canSkip === null
            ? `${target}% is out of reach. Every class you attend still lifts the final figure.`
            : safe
              ? `Still at ${target}% or above.`
              : `${over} ${over === 1 ? 'skip' : 'skips'} too many. You'd fall below ${target}%.`}
        </p>
      </div>

      <div className="relative mt-5">
        {/* Where the margin runs out: past this tick, skips cost the target. */}
        {canSkip !== null && canSkip < remaining ? (
          <span
            aria-hidden
            className="absolute -top-1 h-[1.5rem] w-[2px] rounded-full bg-snow/50"
            style={{ left: `calc(${mark}% + ${(0.5 - mark / 100) * 1.75}rem - 1px)` }}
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
              'h-9 rounded-full border-[1.5px] px-3.5 text-[0.8125rem] font-semibold transition-[background-color,color,border-color,scale] duration-150 active:scale-[0.97]',
              skips === value
                ? 'border-snow bg-snow text-night'
                : 'border-night-line text-snow-muted hover:border-snow-faint hover:text-snow'
            )}
          >
            <span className={cn(skips === value && 'pixel-label')}>
              {label}
              {label === 'Max' ? ` (${value})` : ''}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
