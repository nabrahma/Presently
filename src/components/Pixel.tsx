import { memo, useEffect, useState } from 'react'
import { cn } from '../lib/cn'
import { GLYPH_ROWS } from './SubjectCode'

/*
  Pixel art is the accent, never the voice. It turns up in three places:
  when something is chosen, on a day that was kept, and in the one figure a
  screen is about. Everything here is drawn from round-cornered cells, so the
  pixels read as soft beads of light rather than as a retro game.
*/

/* -------------------------------------------------------------------------- */
/* Dot-matrix figures                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Text on an LED panel: every character a 5 × 7 grid of dots, lit or dark.
 * The dark dots stay faintly visible, which is what makes it read as a
 * display rather than a font. When the value changes the panel relights,
 * column by column.
 */
export const DotMatrix = memo(function DotMatrix({
  value,
  className,
  dim = 0.13
}: {
  value: string
  className?: string
  /** How visible the unlit dots are. */
  dim?: number
}) {
  const chars = [...value.toUpperCase()].filter((char) => GLYPH_ROWS[char])
  const width = chars.length * 6 - 1

  return (
    <span className={cn('relative inline-block', className)}>
      <span className="sr-only">{value}</span>
      <svg aria-hidden viewBox={`0 0 ${width} 7`} className="block h-full w-auto overflow-visible" key={value}>
        {chars.map((char, index) =>
          GLYPH_ROWS[char].flatMap((bits, y) =>
            [0, 1, 2, 3, 4].map((x) => {
              const lit = (bits & (16 >> x)) !== 0
              return (
                <circle
                  key={`${index}-${x}-${y}`}
                  cx={index * 6 + x + 0.5}
                  cy={y + 0.5}
                  r={0.42}
                  fill="currentColor"
                  opacity={lit ? 1 : dim}
                  className={lit ? 'led-dot' : undefined}
                  style={lit ? { animationDelay: `${(index * 6 + x) * 18 + y * 6}ms` } : undefined}
                />
              )
            })
          )
        )}
      </svg>
    </span>
  )
})

/* -------------------------------------------------------------------------- */
/* Day sprites                                                                 */
/* -------------------------------------------------------------------------- */

type Palette = Record<string, string>

/* Seven-by-eight sprites. Letters are palette keys; "." is empty. */
const FLOWERS = [
  [
    '...p...',
    '.p.p.p.',
    '..ppp..',
    'pppcppp',
    '..ppp..',
    '.p.g.p.',
    '...g...',
    '..gg...'
  ],
  [
    '.p.p.p.',
    '.ppppp.',
    '.ppppp.',
    '..ppp..',
    '...g...',
    '.g.g...',
    '..gg...',
    '...g...'
  ],
  [
    '..ppp..',
    '.ppppp.',
    '.ppcpp.',
    '.ppppp.',
    '..ppp..',
    '...g...',
    '.g.g.g.',
    '..ggg..'
  ],
  [
    '.......',
    '..gg...',
    '.ggg.gg',
    '..g.ggg',
    '...g...',
    '...g...',
    '..ggg..',
    '.......'
  ],
  [
    '...p...',
    '...p...',
    'ppppppp',
    '.ppppp.',
    '..ppp..',
    '.pp.pp.',
    '.p...p.',
    '.......'
  ],
  [
    '.......',
    '.pp.pp.',
    'ppppppp',
    'ppppppp',
    '.ppppp.',
    '..ppp..',
    '...p...',
    '.......'
  ]
]

const MISSED = ['.......', '.c...c.', '..c.c..', '...c...', '..c.c..', '.c...c.', '.......', '.......']
const OFF = ['..vvv..', '.vv....', 'vv.....', 'vv.....', 'vv.....', '.vv....', '..vvv..', '.......']

// No red or orange: on the calendar, red only ever means a missed class.
const PETALS = ['#f59ad8', '#ffcb2e', '#9b7bff', '#6fd3ff', '#c6f135', '#f3efe6']

function hash(seed: string) {
  let h = 2166136261
  for (const char of seed) h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  return h >>> 0
}

export type SpriteKind = 'present' | 'absent' | 'off'

/**
 * A kept day, grown into a small flower of soft pixels; a missed day, a coral
 * cross; a day off, a violet moon. The flower and its colour come from the
 * date, so a semester of kept days becomes a garden that never repeats the
 * same way twice, and stays the same on every visit.
 *
 * A day crossed off while on screen grows in from the ground up.
 */
export const PixelSprite = memo(function PixelSprite({
  seed,
  kind,
  fresh = false,
  className
}: {
  seed: string
  kind: SpriteKind
  fresh?: boolean
  className?: string
}) {
  const h = hash(seed)
  const rows = kind === 'present' ? FLOWERS[h % FLOWERS.length] : kind === 'absent' ? MISSED : OFF
  const palette: Palette = {
    p: PETALS[(h >>> 3) % PETALS.length],
    c: kind === 'absent' ? 'var(--color-coral)' : '#ffe27a',
    g: '#3fbf5f',
    v: 'var(--color-violet)'
  }

  return (
    <svg aria-hidden viewBox="-0.1 -0.1 7.2 8.2" className={cn('pixel-sprite', fresh && 'is-new', className)}>
      {rows.flatMap((row, y) =>
        [...row].map((key, x) =>
          key === '.' ? null : (
            <rect
              key={`${x}-${y}`}
              x={x + 0.04}
              y={y + 0.04}
              width={0.92}
              height={0.92}
              rx={0.36}
              fill={palette[key]}
              style={fresh ? { animationDelay: `${(7 - y) * 45}ms` } : undefined}
            />
          )
        )
      )}
    </svg>
  )
})

/* -------------------------------------------------------------------------- */
/* The mark                                                                    */
/* -------------------------------------------------------------------------- */

// A tick set on a 7 × 7 grid of dots: the attendance mark, drawn in light.
const TICK = ['.......', '......#', '.....#.', '#...#..', '.#.#...', '..#....', '.......']

/**
 * Presently's mark: a tick lit on a panel of dots, in a lime tile. It is the
 * one thing every screen says: present, counted, kept.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={cn('shrink-0', className)}>
      <rect width="24" height="24" rx="7" fill="var(--color-lime)" />
      {TICK.flatMap((row, y) =>
        [...row].map((key, x) => (
          <circle
            key={`${x}-${y}`}
            cx={4.6 + x * 2.47}
            cy={4.6 + y * 2.47}
            r={key === '#' ? 1.08 : 0.42}
            fill="#000"
            opacity={key === '#' ? 1 : 0.16}
          />
        ))
      )}
    </svg>
  )
}

/** The mark beside the name, set in the condensed heavy cut. */
export function Logo({ size = 'md', className }: { size?: 'md' | 'lg'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 leading-none text-snow',
        size === 'lg' ? 'text-[1.85rem]' : 'text-[1.5rem]',
        className
      )}
    >
      <LogoMark className="size-[1.15em]" />
      <span className="font-extrabold tracking-[-0.04em] [font-stretch:84%]">presently</span>
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Glyphs and halftone                                                         */
/* -------------------------------------------------------------------------- */

const GLYPHS = {
  moon: { rows: OFF, color: 'var(--color-violet)' },
  star: { rows: FLOWERS[4], color: 'var(--color-amber)' },
  sprout: { rows: FLOWERS[3], color: '#3fbf5f' },
  heart: { rows: FLOWERS[5], color: 'var(--color-coral)' },
  flower: { rows: FLOWERS[0], color: '#f59ad8' }
} as const

/** A single pixel picture, for an empty state or a poster. */
export function PixelGlyph({ name, className }: { name: keyof typeof GLYPHS; className?: string }) {
  const { rows, color } = GLYPHS[name]
  const palette: Palette = { p: color, c: '#ffe27a', g: '#3fbf5f', v: color }
  return (
    <svg aria-hidden viewBox="-0.1 -0.1 7.2 8.2" className={cn('pixel-sprite', className)}>
      {rows.flatMap((row, y) =>
        [...row].map((key, x) =>
          key === '.' ? null : (
            <rect key={`${x}-${y}`} x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.36} fill={palette[key]} />
          )
        )
      )}
    </svg>
  )
}

/**
 * A pool of halftone dots behind a card's content. The colour is the card's
 * state; the pool drifts slowly when `alive`.
 */
export function Halftone({
  color = 'var(--color-lime)',
  alive = false,
  className,
  style
}: {
  color?: string
  alive?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <span
      aria-hidden
      className={cn('halftone', alive && 'is-alive', className)}
      style={{ '--dot': color, ...style } as React.CSSProperties}
    >
      <i />
      <i />
      <i />
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* The poster                                                                  */
/* -------------------------------------------------------------------------- */

export interface PosterFrame {
  value: string
  caption: string
}

/**
 * A proof sheet for the idea of the app: a halftone field, a registration
 * grid, film grain, and the numbers that matter lit on an LED panel. Given
 * several frames it cycles through them, so the page explains itself.
 */
export function LedPoster({
  frames,
  tag,
  lines,
  className
}: {
  frames: PosterFrame[]
  tag: string
  lines: [string, string]
  className?: string
}) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (frames.length < 2) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % frames.length), 2600)
    return () => window.clearInterval(timer)
  }, [frames.length])

  const frame = frames[Math.min(index, frames.length - 1)]

  return (
    <div
      aria-hidden
      className={cn('@container hud-grid grain relative isolate overflow-hidden rounded-panel bg-night-raised', className)}
    >
      {/* The field stays out of the middle, where the figure is read. */}
      <Halftone
        alive
        color="color-mix(in srgb, var(--color-lime) 55%, transparent)"
        className="[mask-image:radial-gradient(38%_42%_at_50%_50%,transparent_55%,#000_100%)]"
      />

      {/* Proof-sheet furniture: what this is, and when. */}
      <div className="absolute top-5 left-5 font-mono text-[0.6875rem] leading-relaxed tracking-[0.08em] text-snow-muted uppercase md:top-6 md:left-7">
        <p className="text-snow">Presently</p>
        <p>Attendance record</p>
        <p>{tag}</p>
      </div>
      <div className="absolute top-5 right-5 rounded-lg border border-snow/20 bg-night/40 px-3 py-2 font-mono text-[0.6875rem] leading-relaxed tracking-[0.08em] text-snow-muted uppercase backdrop-blur-sm md:top-6 md:right-7">
        <p className="text-lime">Live</p>
        <p>{frame.caption}</p>
      </div>

      <PixelGlyph name="flower" className="absolute top-[38%] left-[12%] h-9 rotate-[-12deg] opacity-90" />
      <PixelGlyph name="moon" className="absolute right-[16%] bottom-[30%] h-8 rotate-[14deg]" />
      <PixelGlyph name="star" className="absolute top-[22%] right-[30%] h-6" />
      <PixelGlyph name="sprout" className="absolute bottom-[14%] left-[46%] h-7" />

      {/* The figure sits on its own dark LED plate, so it reads against
          whatever the field is doing behind it. */}
      <div className="absolute inset-0 grid place-items-center">
        <div className="rounded-[1.4rem] border border-snow/10 bg-night/85 px-[4cqi] py-[3cqi] shadow-[0_0_60px_rgb(0_0_0/0.6)] backdrop-blur-md">
          <DotMatrix
            value={frame.value}
            dim={0.1}
            className="h-[clamp(4rem,14cqi,7.5rem)] text-lime drop-shadow-[0_0_18px_rgb(198_241_53/0.35)]"
          />
        </div>
      </div>

      <div className="absolute bottom-5 left-5 rounded-xl bg-night/55 px-3 py-2 font-poster text-[1.375rem] leading-tight text-snow backdrop-blur-sm md:bottom-6 md:left-7 md:text-[1.5rem]">
        <p>{lines[0]}</p>
        <p className="text-snow-muted">{lines[1]}</p>
      </div>
    </div>
  )
}
