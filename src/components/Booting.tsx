import { motion } from 'motion/react'

/**
 * Shown while the session resolves and while a lazily-loaded screen arrives.
 *
 * Deliberately a pulse rather than a spinner: on a fast connection it appears
 * for a few frames, and a spinner that brief reads as a flicker.
 */
export function Booting() {
  return (
    <div className="flex h-full min-h-48 flex-col items-center justify-center gap-4">
      <motion.span
        className="h-3 w-3 rounded-full bg-lime"
        animate={{ opacity: [1, 0.25, 1], scale: [1, 0.75, 1] }}
        transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <p className="text-[0.85rem] text-snow-muted italic">Loading</p>
    </div>
  )
}
