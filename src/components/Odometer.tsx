import { motion } from 'motion/react'
import { cn } from '../lib/cn'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * A number whose digits roll to their new value, like a scoreboard.
 *
 * It exists for one moment: marking a class and watching the margin move. The
 * figure that changed is the one being read, so it rolls rather than swaps.
 * Nothing animates on first paint unless asked; a screen that is opened every
 * day should not perform a count-up every time.
 *
 * Columns are keyed from the right, so 9 becoming 10 adds a tens column and
 * the units roll from 9 to 0, as a counter would.
 */
export function Odometer({
  value,
  className,
  rollIn = false
}: {
  /** Digits and anything else: "62.5", "–", "18". Non-digits sit still. */
  value: string
  className?: string
  /** Roll up from zero on mount, for the one figure a screen is about. */
  rollIn?: boolean
}) {
  const chars = [...value]

  return (
    <span className={cn('relative inline-flex tabular-nums', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex">
        {chars.map((char, index) => {
          const fromRight = chars.length - index
          if (!/\d/.test(char)) {
            return (
              <span key={`s${fromRight}-${char}`} className="inline-block">
                {char}
              </span>
            )
          }

          const digit = Number(char)
          return (
            <span key={`d${fromRight}`} className="odometer-digit">
              {/* Sets the column's width from the face's own digit. */}
              <span className="invisible">0</span>
              <motion.span
                className="absolute inset-x-0 top-0 flex flex-col"
                initial={rollIn ? { y: '0em' } : false}
                animate={{ y: `${-digit}em` }}
                transition={{
                  type: 'spring',
                  duration: rollIn ? 0.9 : 0.55,
                  bounce: 0,
                  delay: rollIn ? 0.08 + fromRight * 0.06 : fromRight * 0.03
                }}
              >
                {DIGITS.map((face) => (
                  <span key={face} className="block h-[1em] leading-[1em]">
                    {face}
                  </span>
                ))}
              </motion.span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
