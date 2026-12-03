import type { ReactNode } from 'react'

interface EmptyProps {
  icon: ReactNode
  title: string
  text: string
  action?: ReactNode
}

/** A quiet panel on paper for a list with nothing in it yet, saying why. */
export function Empty({ icon, title, text, action }: EmptyProps) {
  return (
    <div className="flex flex-col items-center rounded-card bg-mist px-6 py-9 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-ink text-snow">{icon}</div>
      <h3 className="text-[1.2rem] leading-tight font-extrabold tracking-[-0.03em]">{title}</h3>
      <p className="mt-2 max-w-[17rem] text-[0.86rem] leading-relaxed text-ink-muted">{text}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
