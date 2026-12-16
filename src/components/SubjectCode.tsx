import { memo } from 'react'
import type { Subject } from '../types'

// A 5 × 7 alphabet. The five low bits of each number form one row.
export const GLYPH_ROWS: Record<string, number[]> = {
  A: [14, 31, 27, 27, 31, 27, 27],
  B: [30, 27, 27, 30, 27, 27, 30],
  C: [15, 31, 24, 24, 24, 31, 15],
  D: [30, 31, 27, 27, 27, 31, 30],
  E: [31, 31, 24, 30, 24, 31, 31],
  F: [31, 31, 24, 30, 24, 24, 24],
  G: [15, 31, 24, 27, 27, 31, 15],
  H: [27, 27, 27, 31, 27, 27, 27],
  I: [31, 31, 14, 14, 14, 31, 31],
  J: [15, 15, 3, 3, 27, 31, 14],
  K: [27, 27, 30, 28, 30, 27, 27],
  L: [24, 24, 24, 24, 24, 31, 31],
  M: [17, 27, 31, 31, 27, 27, 27],
  N: [17, 25, 29, 31, 23, 19, 17],
  O: [14, 31, 27, 27, 27, 31, 14],
  P: [30, 31, 27, 31, 30, 24, 24],
  Q: [14, 31, 27, 27, 27, 30, 15],
  R: [30, 31, 27, 30, 30, 27, 27],
  S: [15, 31, 24, 14, 3, 31, 30],
  T: [31, 31, 14, 14, 14, 14, 14],
  U: [27, 27, 27, 27, 27, 31, 14],
  V: [27, 27, 27, 27, 27, 14, 4],
  W: [27, 27, 27, 31, 31, 27, 17],
  X: [27, 27, 14, 4, 14, 27, 27],
  Y: [27, 27, 27, 14, 4, 4, 4],
  Z: [31, 31, 3, 14, 24, 31, 31],
  0: [14, 27, 27, 31, 27, 27, 14],
  1: [4, 12, 28, 12, 12, 12, 31],
  2: [30, 31, 3, 14, 24, 31, 31],
  3: [30, 31, 3, 14, 3, 31, 30],
  4: [3, 7, 15, 27, 31, 3, 3],
  5: [31, 31, 24, 30, 3, 31, 30],
  6: [15, 31, 24, 30, 27, 31, 14],
  7: [31, 31, 3, 6, 12, 12, 12],
  8: [14, 27, 27, 14, 27, 27, 14],
  9: [14, 31, 27, 15, 3, 31, 30],
  '-': [0, 0, 0, 14, 14, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [1, 1, 2, 4, 8, 16, 16],
  '.': [0, 0, 0, 0, 0, 12, 12],
  '%': [24, 25, 2, 4, 8, 19, 3],
  ':': [0, 12, 12, 0, 12, 12, 0],
  ' ': [0, 0, 0, 0, 0, 0, 0]
}

function trace(rows: number[]) {
  let path = ''
  rows.forEach((bits, y) => {
    for (let x = 0; x < 5; x++) {
      if (bits & (16 >> x)) path += `M${x} ${y}h1v1h-1Z`
    }
  })
  return path
}

const glyphs = new Map(Object.entries(GLYPH_ROWS).map(([char, rows]) => [char, trace(rows)]))

export function abbreviation({ code, name }: Pick<Subject, 'code' | 'name'>) {
  const words = name.toUpperCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const meaningful = words.filter((word) => !['AND', 'THE', 'OF', 'TO', 'IN', 'FOR'].includes(word))
  const initials =
    meaningful.length > 1
      ? meaningful.map((word) => [...word][0]).join('')
      : [...(meaningful[0] ?? name)].slice(0, 3).join('')
  const value = code?.trim().toUpperCase()
  const label = value && value.length <= 6 ? value : initials
  return [...label].slice(0, 6).join('')
}

export const SubjectCode = memo(function SubjectCode({ label }: { label: string }) {
  const chars = [...label]
  if (chars.some((c) => !glyphs.has(c))) {
    return (
      <span aria-hidden className="font-poster text-[min(26cqi,2.4rem)] leading-none">
        {label}
      </span>
    )
  }

  return (
    <svg aria-hidden className="course-code" shapeRendering="crispEdges" viewBox={`0 0 ${chars.length * 6} 8`}>
      {chars.map((char, index) => (
        <g key={index} transform={`translate(${6 * index} 0)`}>
          <g className="code-letter" style={{ animationDelay: `${index * 35}ms` }}>
            <path d={glyphs.get(char)} transform="translate(.65 .85)" fill="var(--color-snow)" />
            <path d={glyphs.get(char)} fill="currentColor" />
          </g>
        </g>
      ))}
    </svg>
  )
})
