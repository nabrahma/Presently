import type { ReactNode } from 'react'

interface EmptyProps {
  icon: ReactNode
  /** A pixel picture to show instead of the icon. */
  art?: ReactNode
  title: string
  text: string
  action?: ReactNode
}

/** A quiet panel on paper for a list with nothing in it yet, saying why. */
export function Empty({ icon, art, title, text, action }: EmptyProps) {
  return (
    <div className="flex flex-col items-center tile bg-mist px-6 py-9 text-center">
      {art ? (
        <div className="mb-4 h-14 [&>svg]:h-full">{art}</div>
      ) : (
        <div className="mb-4 grid size-12 place-items-center rounded-full bg-ink text-snow">{icon}</div>
      )}
      <h3 className="poster text-[1.375rem]">{title}</h3>
      <p className="mt-2 max-w-[17rem] text-[0.875rem] leading-relaxed text-ink-muted">{text}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
