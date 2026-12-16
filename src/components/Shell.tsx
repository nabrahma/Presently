import { Suspense, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, CircleSlash, Layers, Sun, UserRound } from './Icons'
import { LogoMark } from './Pixel'
import { Booting } from './Booting'
import { cn } from '../lib/cn'
import { useStore } from '../lib/store'

const NAV = [
  { to: '/', label: 'Today', end: true, Icon: Sun },
  { to: '/subjects', label: 'Subjects', end: false, Icon: Layers },
  { to: '/calendar', label: 'Calendar', end: false, Icon: CalendarDays },
  { to: '/settings', label: 'Settings', end: false, Icon: UserRound }
]

/**
 * The frame every signed-in screen sits in. One set of navigation links: a
 * floating pill at the bottom of a phone, the same pill in the top bar of a
 * wider screen. The content between is the only thing that scrolls, and on a
 * desktop the screens size themselves to it, so nothing needs scrolling to be
 * seen at once.
 */
export function Shell() {
  const location = useLocation()
  const { online, syncing, pendingCount, isDemo, profile } = useStore()
  const scrollRef = useRef<HTMLElement>(null)

  // A persistent scroll container keeps its offset, so without this, arriving
  // at a new screen already scrolled halfway down is the default.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [location.pathname])

  return (
    <div className="app-shell relative flex h-full w-full flex-col">
      {/* The top bar floats; what scrolls under it is blurred, not cut. */}
      <div className="absolute inset-x-0 top-0 z-20">
        <div
          aria-hidden
          className="edge-blur top-0 [--edge-fade:1.25rem] md:[--edge-fade:1rem]"
          style={{ '--edge-direction': 'to bottom' } as React.CSSProperties}
        />
        <div className="relative mx-auto flex w-full max-w-[110rem] items-center justify-between gap-4 px-5 pt-[max(0.7rem,env(safe-area-inset-top))] pb-2 md:px-8 md:py-4">
          <NavLink to="/" aria-label="Presently, go to today">
            <Wordmark />
          </NavLink>
          <div className="flex items-center gap-2">
            <StatusFlag online={online} syncing={syncing} pending={pendingCount} demo={isDemo} />
            {profile ? (
              <span className="hidden h-9 items-center rounded-full border border-night-line px-3.5 font-mono text-[0.75rem] text-snow-muted uppercase lg:flex">
                Sem {profile.semester} · {profile.branch}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <nav
        aria-label="Sections"
        className="absolute inset-x-0 bottom-0 z-20 order-last shrink-0 px-4 pt-1.5 pb-[max(0.6rem,var(--safe-bottom))] md:top-3.5 md:right-auto md:bottom-auto md:left-1/2 md:-translate-x-1/2 md:p-0"
      >
        <div aria-hidden className="edge-blur bottom-0 [--edge-fade:0.875rem] md:hidden" />
        <div className="relative mx-auto flex max-w-sm items-center gap-1 rounded-full border border-night-line bg-night-raised/80 p-1.5 backdrop-blur-xl md:max-w-none">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[0.8125rem] font-semibold transition-colors duration-150',
                  'md:h-10 md:flex-none md:px-4',
                  isActive ? 'text-night' : 'text-snow-muted hover:text-snow'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="dock-active"
                      className="absolute inset-0 rounded-full bg-lime"
                      transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                    />
                  ) : null}
                  <Icon size={17} strokeWidth={2.2} className="relative z-10 shrink-0" />
                  <span className={cn('relative z-10', isActive ? 'pixel-label' : 'sr-only md:not-sr-only')}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <main
        ref={scrollRef}
        className="scroll-region min-h-0 flex-1 px-3 pt-[calc(max(0.7rem,env(safe-area-inset-top))+4.25rem)] pb-[calc(max(0.6rem,var(--safe-bottom))+4.75rem)] md:px-8 md:pt-[5.5rem] md:pb-0"
      >
        <div className="shell-content mx-auto flex min-h-full w-full max-w-[38rem] flex-col pb-3 md:max-w-[110rem] md:pb-6 lg:h-full">
          <Suspense fallback={<Booting />}>
            <div className="route-body flex flex-1 flex-col lg:min-h-0 lg:*:min-h-0" key={location.pathname}>
              <Outlet />
            </div>
          </Suspense>
        </div>
      </main>
    </div>
  )
}

/** The name and mark, wherever the brand appears. */
export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' | 'inherit' }) {
  return (
    <span className="inline-flex items-center">
      <LogoMark className={size === 'lg' ? 'size-11' : 'size-10'} />
      <span className="sr-only">Presently</span>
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
  const flag =
    'flex h-9 items-center gap-2 rounded-full border border-night-line px-3.5 font-mono text-[0.75rem] text-snow-muted uppercase'

  if (demo) {
    return (
      <span className={flag}>
        <span aria-hidden className="size-2 rounded-full bg-violet" />
        Demo
      </span>
    )
  }
  if (!online) {
    return (
      <span className={flag}>
        <CircleSlash size={13} />
        Offline
      </span>
    )
  }
  if (syncing || pending > 0) {
    return (
      <span className={flag}>
        <motion.span
          aria-hidden
          className="size-2 rounded-full bg-lime"
          animate={{ opacity: [1, 0.25, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        {syncing ? 'Syncing' : `${pending} queued`}
      </span>
    )
  }
  return null
}
