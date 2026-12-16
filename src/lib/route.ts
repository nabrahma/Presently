import type { Subject } from '../types'

const FILLER = new Set(['AND', 'THE', 'OF', 'TO', 'IN', 'FOR', 'A', 'AN'])

/**
 * The letters on a subject's route bullet: its code when the code is short
 * enough to read in a circle, otherwise the initials of its name. "DSA" stays
 * "DSA"; "Discrete Mathematics" with code "MA201" becomes "DM".
 */
export function routeLabel({ code, name }: Pick<Subject, 'code' | 'name'>): string {
  const short = code?.trim().toUpperCase()
  if (short && short.length <= 3) return short

  const words = (name.toUpperCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !FILLER.has(word))
  if (words.length > 1) return words.map((word) => [...word][0]).join('').slice(0, 3)
  return [...(words[0] ?? name.toUpperCase())].slice(0, 2).join('')
}

/** Black or white, whichever reads better on a subject's colour. */
export function inkOn(hex: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return '#000000'
  const value = parseInt(match[1], 16)
  const channel = (shift: number) => {
    const c = ((value >> shift) & 255) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
  // Contrast against black is (L + 0.05) / 0.05; against white 1.05 / (L + 0.05).
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#000000' : '#ffffff'
}
