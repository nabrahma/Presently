import { useEffect, useRef } from 'react'

// The folder watches the pointer or glances down at the selected subject.
export function Folder({ open }: { open: boolean }) {
  const eyes = useRef<SVGGElement>(null)
  useEffect(() => {
    const pupils = eyes.current
    if (!pupils) return
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)')
    function look(event: PointerEvent) {
      if (!motion.matches || !pupils) return
      const box = pupils.ownerSVGElement!.getBoundingClientRect()
      const x = event.clientX - box.left - box.width / 2
      const y = event.clientY - box.top - box.height / 2
      const distance = Math.max(Math.hypot(x, y), 50)
      pupils.setAttribute('transform', `translate(${Math.round((x * 2) / distance)} ${Math.round(y / distance)})`)
    }
    const reset = () => pupils.removeAttribute('transform')
    window.addEventListener('pointermove', look)
    document.documentElement.addEventListener('pointerleave', reset)
    motion.addEventListener('change', reset)
    return () => {
      window.removeEventListener('pointermove', look)
      document.documentElement.removeEventListener('pointerleave', reset)
      motion.removeEventListener('change', reset)
    }
  }, [])
  return (
    <svg className="folder" data-reading={open} viewBox="0 0 32 26" shapeRendering="crispEdges" aria-hidden>
      <path fill="#7560d4" d="M1 5h2V3h10v2h2v2h14v16H1Z" />
      <g className="file-paper">
        <path fill="#faf8eb" d="M5 6h21v15H5Z" />
        <path fill="#afa1ff" d="M7 8h10v1H7ZM7 11h16v1H7Z" />
      </g>
      <path fill="#abfb58" d="M1 10h1v1h11V9h2V8h16v14h-2v2H3v-2H1Z" />
      <g className="folder-blink">
        <path fill="#faf8eb" d="M6 14h1v-2h6v2h1v5h-1v1H7v-1H6ZM17 14h1v-2h6v2h1v5h-1v1h-6v-1h-1Z" />
        <g ref={eyes}>
          <path fill="#101016" d="M8 14h4v5H8ZM19 14h4v5h-4Z" />
        </g>
      </g>
    </svg>
  )
}
