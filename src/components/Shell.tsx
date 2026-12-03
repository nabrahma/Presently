import { Suspense, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, CircleSlash, House, Layers, Settings2 } from 'lucide-react'
import { Booting } from './Booting'
import { cn } from '../lib/cn'
import { useStore } from '../lib/store'

const NAV = [
  { to: '/', label: 'Today', icon: House, end: true },
  { to: '/subjects', label: 'Subjects', icon: Layers, end: false },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, end: false },
  { to: '/settings', label: 'Settings', icon: Settings2, end: false }
]

/**
 * The persistent frame every screen renders into.
 *
 * One layout, three sizes. Below `md` it is a phone: a bottom dock and a single
 * column. From `md` the same nav becomes a sidebar rail. From `lg` screens get
 * the room for the two-column workspaces the screens themselves opt into.
 *
 * The navigation is a single element that restyles rather than a phone copy
 * plus a desktop copy, so there is only ever one set of links in the document.
 */
export function Shell() {
  const location = useLocation()
  const { online, syncing, pendingCount, isDemo } = useStore()
  const scrollRef = useRef<HTMLElement>(null)

  // A persistent scroll container keeps its offset, so without this, arriving
  // at a new screen already scrolled halfway down is the default. Assigning
  // scrollTop is an instant jump, which is what a navigation should be.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [location.pathname])

  return (
    <div className="flex h-full w-full flex-col md:flex-row">
      <nav
        aria-label="Sections"
        className={cn(
          // Phone: a floating dock pinned under the content.
          'order-last shrink-0 px-3 pt-2 md:order-first',
          // Desktop: a full-height rail beside it.
          'md:flex md:w-[14.5rem] md:flex-col md:border-r md:border-night-line md:px-4 md:py-6 lg:w-[16rem]',
          // The safe area only exists on the phone layout; the rail ignores it.
          'pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-6'
        )}
      >
        <NavLink
          to="/"
          className="mb-8 hidden items-center gap-2 px-2 md:flex"
          aria-label="Presently, go to today"
        >
          <Wordmark size="lg" />
        </NavLink>

        <div
          className={cn(
            'flex items-center gap-1 rounded-full border border-night-line bg-night-raised p-1.5',
            // The rail drops the pill container and stacks the links.
            'md:flex-col md:items-stretch md:gap-1 md:rounded-none md:border-0 md:bg-transparent md:p-0'
          )}
        >
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-12 flex-1 items-center justify-center gap-2 rounded-full',
                  'text-[0.84rem] font-semibold tracking-[-0.01em] transition-colors',
                  'md:h-12 md:flex-none md:justify-start md:gap-3 md:px-4 md:text-[0.95rem]',
                  isActive ? 'text-night' : 'text-snow-muted hover:text-snow'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    /* One element slides between tabs rather than four
                       cross-fading, which is what makes it read as a control. */
                    <motion.span
                      layoutId="dock-active"
                      className="absolute inset-0 rounded-full bg-lime"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  ) : null}
                  <Icon size={18} strokeWidth={2.1} className="relative z-10 shrink-0" />
                  {/* On a phone only the current tab spells its name out, so the
                      dock stays four calm icons with one bright pill. The name
                      is always there for a screen reader. */}
                  <span className={cn('relative z-10', isActive ? null : 'sr-only md:not-sr-only')}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        <p className="mt-auto hidden px-2 text-[0.82rem] leading-snug text-snow-faint italic md:block">
          Attendance, without the mental arithmetic.
        </p>
      </nav>

      {/*
        min-h-0 is load-bearing. A flex item defaults to min-height:auto, so
        without it this column refuses to shrink below its content, the main
        region never becomes the thing that scrolls, and the dock is pushed off
        the bottom of the viewport.
      */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between px-5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-2 md:justify-end md:px-8 md:pt-6 md:pb-2">
          <NavLink to="/" className="flex items-center md:hidden" aria-label="Presently, go to today">
            <Wordmark />
          </NavLink>

          <StatusFlag online={online} syncing={syncing} pending={pendingCount} demo={isDemo} />
        </header>

        <main ref={scrollRef} className="scroll-region min-h-0 flex-1 px-3 md:px-8">
          {/* Content stops widening well before the viewport does; a data row
              stretched across 1600px is unreadable. */}
          <div className="mx-auto w-full max-w-[30rem] md:max-w-[44rem] lg:max-w-[74rem]">
            {/*
              Screens swap instantly, as a native tab bar does; the sliding
              indicator is the motion. A cross-fade here made the old screen
              finish fading out before the new one could start, and rendered
              the new screen twice (the outgoing layer's Outlet already shows
              the new route). On a phone that was up to most of a second
              between the indicator moving and the screen appearing, long
              enough that people tapped again thinking the first tap missed.
            */}
            <Suspense fallback={<Booting />}>
              <Outlet />
            </Suspense>
            {/* Clears the dock so the last row is never trapped behind it. */}
            <div aria-hidden className="h-4 md:h-10" />
          </div>
        </main>
      </div>
    </div>
  )
}

/** The name, heavy, with the lime full stop that marks the app. */
export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span
      className={cn(
        'flex items-baseline font-extrabold tracking-[-0.045em] text-snow',
        size === 'lg' ? 'text-[1.6rem]' : 'text-[1.2rem]'
      )}
    >
      Presently
      <span aria-hidden className={cn('ml-0.5 rounded-full bg-lime', size === 'lg' ? 'h-2 w-2' : 'h-1.5 w-1.5')} />
    </span>
  )
}

function StatusFlag({
  online,
  syncing,
  pending,
  demo
}: {
  online: boolean
  syncing: boolean
  pending: number
  demo: boolean
}) {
  const pill =
    'flex h-8 items-center gap-1.5 rounded-full border border-night-line px-3 text-[0.78rem] font-semibold text-snow'

  if (demo) {
    return (
      <span className={pill}>
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-violet" />
        Demo
      </span>
    )
  }
  if (!online) {
    return (
      <span className={pill}>
        <CircleSlash size={12} strokeWidth={2.2} />
        Offline
      </span>
    )
  }
  if (syncing || pending > 0) {
    return (
      <span className={pill}>
        <motion.span
          aria-hidden
          className="h-1.5 w-1.5 rounded-full bg-lime"
          animate={{ opacity: [1, 0.25, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        {syncing ? 'Syncing' : `${pending} queued`}
      </span>
    )
  }
  return null
}
