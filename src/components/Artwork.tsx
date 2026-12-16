import { glints, palette, strides, type Layer } from './pixels'

// Join horizontal runs into one SVG path per colour. Compile the hand-drawn
// grids once on import so marking a class doesn't rebuild any sprite geometry.
export function pixelPaths(layers: Layer[], colors = palette) {
  return layers.map(([left, top, rows], i) => {
    const paths = new Map<string, string>()
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const key = row[x]
        const start = x++
        while (row[x] === key) x++
        if (key === '.') continue
        const width = x - start
        paths.set(key, (paths.get(key) ?? '') + `M${left + start} ${top + y}h${width}v1h-${width}Z`)
      }
    })
    return (
      <g key={i}>
        {Array.from(paths, ([key, d]) => (
          <path key={key} d={d} fill={colors[key]} />
        ))}
      </g>
    )
  })
}

export function BrandMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-[1.18em]">
      <path
        fill="var(--color-lime)"
        d="M5 0h6v1h2v1h1v1h1v2h1v6h-1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2v-1H1v-2H0V5h1V3h1V2h1V1h2Z"
      />
      <path
        fill="var(--color-night)"
        d="M3 7h2v1h1v1h1V8h1V7h1V6h1V5h1V4h2v3h-1v1h-1v1h-1v1H9v1H8v1H6v-1H5v-1H4V9H3Z"
      />
    </svg>
  )
}

export function Smile() {
  return (
    <svg aria-hidden viewBox="0 0 15 15" shapeRendering="crispEdges" fill="currentColor" className="w-full">
      <path d="M4 3h2v4H4zM9 3h2v4H9zM2 8h2v2h2v1h3v-1h2V8h2v2h-1v1h-2v2H5v-2H3v-1H2z" />
    </svg>
  )
}

export function Underline() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 60 5"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="absolute top-[84%] left-0 h-[16%] w-full fill-lime"
    >
      <path d="M0 3h7V2h12V1h34v1h6v1H20v1H7v1H0z" />
    </svg>
  )
}

const mascot = strides.map((frame) => pixelPaths(frame))
const sparkle = glints.map((rows) => {
  const offset = -(rows.length >> 1)
  return pixelPaths([[offset, offset, rows]], { x: 'currentColor' })
})

export function CalendarRunner({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 57 39" shapeRendering="crispEdges" className={className}>
      {mascot.map((frame, i) => (
        <g key={i} className="run-frame" style={{ animationDelay: `${i * 125}ms` }}>
          {frame}
        </g>
      ))}
      {sparkle.map((paths, i) => (
        <g key={i} className={`pixel-star star-${i}`}>
          <g transform="translate(7 5)" className="text-lime">
            {paths}
          </g>
          <g transform="translate(51 22)" className="text-violet">
            {sparkle[2 - i]}
          </g>
        </g>
      ))}
    </svg>
  )
}
