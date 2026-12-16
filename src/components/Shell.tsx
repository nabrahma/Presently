import { Suspense, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { CircleSlash, GraduationCap } from './Icons'
import { BrandMark } from './Artwork'
import { Booting } from './Booting'
import { cn } from '../lib/cn'
import { useStore } from '../lib/store'

// Keep the tab glyphs on the same 16px grid as the checkmark.
const NAV = [
  { to: '/', label: 'Today', end: true, icon: 'M7 1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1V7h2V5h2V3h2Z' },
  { to: '/subjects', label: 'Subjects', end: false, icon: 'M1 2h5v1h1v11H6v-1H1ZM15 2h-5v1H9v11h1v-1h5Z' },
  {
    to: '/calendar',
    label: 'Calendar',
    end: false,
    icon: 'M1 3h3V1h2v2h4V1h2v2h3v12H1Zm2 4v6h10V7Zm2 2h2v2H5Zm4 0h2v2H9Z'
  },
  {
    to: '/settings',
    label: 'Settings',
    end: false,
    icon: 'M6 1h4v2h3v3h2v4h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3Zm0 5v4h4V6Z'
  }
]

/** One set of navigation links moves between the desktop header and phone dock. */
export function Shell() {
  const location = useLocation()
  const { online, syncing, pendingCount, isDemo, profile } = useStore()
  const scrollRef = useRef<HTMLElement>(null)

  // A persistent scroll container keeps its offset, so without this, arriving
  // at a new screen already scrolled halfway down is the default. Assigning
  // scrollTop is an instant jump, which is what a navigation should be.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [location.pathname])

  return (
    <div className="app-shell flex h-full w-full flex-col">
      <div className="mx-auto flex w-full max-w-[96rem] shrink-0 items-center justify-between px-5 pt-[max(0.55rem,env(safe-area-inset-top))] pb-1 md:px-8 md:py-4 lg:py-5">
        <NavLink to="/" className="text-[1.75rem] lg:text-[2.25rem]" aria-label="Presently, go to today">
          <Wordmark size="inherit" />
        </NavLink>
        <div className="flex items-center gap-3">
          <StatusFlag online={online} syncing={syncing} pending={pendingCount} demo={isDemo} />
          {profile && (
            <span className="hidden items-center gap-2 text-sm font-semibold text-snow-muted lg:flex">
              <GraduationCap size={18} /> Sem {profile.semester}
            </span>
          )}
        </div>
      </div>

      <nav
        aria-label="Sections"
        className="order-last z-10 shrink-0 px-3 pt-1.5 pb-[max(0.45rem,var(--safe-bottom))] md:absolute md:top-3 lg:top-4 md:left-1/2 md:-translate-x-1/2 md:p-0"
      >
        <div className="mx-auto flex max-w-md items-center gap-1 border-2 border-night-line bg-night-raised p-1 md:max-w-none">
          {NAV.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-12 flex-1 flex-col items-center justify-center gap-1',
                  'text-[0.67rem] font-bold tracking-[-0.01em] transition-colors',
                  'md:h-10 md:flex-none md:flex-row md:gap-1.5 md:px-2.5 lg:gap-2 md:text-[0.86rem] lg:px-5',
                  isActive ? 'text-night' : 'text-snow-muted hover:text-snow'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="dock-active"
                      className="absolute inset-0 bg-lime shadow-[inset_0_-3px_#79c937]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    shapeRendering="crispEdges"
                    className="relative z-10 size-4 shrink-0 fill-current"
                  >
                    <path fillRule="evenodd" d={icon} />
                  </svg>
                  <span className="relative z-10">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <main ref={scrollRef} className="scroll-region min-h-0 flex-1 px-3 md:px-8">
        <div className="shell-content mx-auto w-full max-w-[38rem] md:max-w-[92rem] md:border-t md:border-night-line md:pt-3">
          <Suspense fallback={<Booting />}>
            <div className="route-body" key={location.pathname}>
              <Outlet />
            </div>
          </Suspense>
          {/* Clears the dock so the last row is never trapped behind it. */}
          <div aria-hidden className="h-0 md:h-4" />
        </div>
      </main>
    </div>
  )
}

export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' | 'inherit' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[0.22em] font-poster uppercase leading-none text-snow [&>svg]:size-[.88em]',
        size === 'lg' ? 'text-[2.25rem]' : size === 'md' && 'text-[1.85rem]'
      )}
    >
      <BrandMark />
      Presently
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
  const flag = 'flex h-8 items-center gap-1.5 border border-night-line px-3 text-[0.78rem] font-semibold text-snow'

  if (demo) {
    return (
      <span className={flag}>
        <span aria-hidden className="h-1.5 w-1.5 bg-violet" />
        Demo
      </span>
    )
  }
  if (!online) {
    return (
      <span className={flag}>
        <CircleSlash size={12} />
        Offline
      </span>
    )
  }
  if (syncing || pending > 0) {
    return (
      <span className={flag}>
        <motion.span
          aria-hidden
          className="h-1.5 w-1.5 bg-lime"
          animate={{ opacity: [1, 0.25, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        {syncing ? 'Syncing' : `${pending} queued`}
      </span>
    )
  }
  return null
}
