import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCheck,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  Mail,
  MailCheck,
  Play
} from '../components/Icons'
import { Booting } from '../components/Booting'
import { LedPoster } from '../components/Pixel'
import { Sheet } from '../components/Sheet'
import './Auth.css'
import { Paper } from '../components/Panel'
import { Wordmark } from '../components/Shell'
import { useStore } from '../lib/store'
import { describeError, supabase } from '../lib/supabaseClient'

type Mode = 'signIn' | 'signUp'
type Method = 'link' | 'password'

const RESEND_SECONDS = 45

export function Auth() {
  const navigate = useNavigate()
  const { userId, hydrated, profile, cloud, startDemo, isDemo } = useStore()

  const [mode, setMode] = useState<Mode>('signIn')
  const [method, setMethod] = useState<Method>('link')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    timerRef.current = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [cooldown])

  if (userId && !hydrated) return <Booting />
  if (userId) return <Navigate to={profile?.onboarded ? '/' : '/onboarding'} replace />
  if (isDemo) return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return

    const address = email.trim().toLowerCase()
    if (!address) {
      setError('Enter your email address.')
      return
    }
    if (!supabase) {
      setError('This build has no Supabase credentials, so accounts are unavailable.')
      return
    }
    if (method === 'password' && password.length < 6) {
      setError('Passwords need at least 6 characters.')
      return
    }

    setBusy(true)
    setError('')

    try {
      // Links must return to this exact origin, or the session is created
      // somewhere the person is not.
      const emailRedirectTo = `${window.location.origin}/`

      if (method === 'link') {
        const { error: failure } = await supabase.auth.signInWithOtp({
          email: address,
          options: { emailRedirectTo, shouldCreateUser: true }
        })
        if (failure) throw failure
        setSentTo(address)
        setCooldown(RESEND_SECONDS)
      } else if (mode === 'signUp') {
        const { data, error: failure } = await supabase.auth.signUp({
          email: address,
          password,
          options: { emailRedirectTo }
        })
        if (failure) throw failure

        // Supabase returns a user with no identities for an address that is
        // already taken, rather than an error.
        if (data.user && data.user.identities?.length === 0) {
          setError('That email already has an account. Sign in instead.')
          setMode('signIn')
          return
        }
        if (!data.session) {
          setSentTo(address)
          setCooldown(RESEND_SECONDS)
          return
        }
        navigate('/onboarding', { replace: true })
      } else {
        const { error: failure } = await supabase.auth.signInWithPassword({
          email: address,
          password
        })
        if (failure) throw failure
        navigate('/', { replace: true })
      }
    } catch (failure) {
      setError(describeError(failure))
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <Frame>
        <Paper>
          <div className="grid size-14 place-items-center rounded-full bg-lime text-night">
            <MailCheck size={22} />
          </div>
          <h2 className="poster mt-6 text-[1.9rem]">Check your inbox</h2>
          <p className="mt-4 text-[1rem] leading-relaxed text-ink-muted">
            {method === 'link' ? 'A sign-in link' : 'A confirmation link'} is on its way to{' '}
            <span className="font-bold text-ink [overflow-wrap:anywhere]">{sentTo}</span>. Open it in this browser
            to continue.
          </p>
          <button
            type="button"
            className="btn-secondary mt-8 w-full"
            disabled={cooldown > 0 || busy}
            onClick={() => {
              setSentTo('')
              setEmail(sentTo)
            }}
          >
            {cooldown > 0 ? `Retry in ${cooldown}s` : 'Use a different email'}
          </button>
        </Paper>
      </Frame>
    )
  }

  return (
    <Frame>
      <section className="paper auth-card">
        
        {cloud ? (
          <>
            <h2 className="poster">{mode === 'signIn' ? 'Sign in' : 'Sign up'}</h2>
            <p className="auth-switch">
              {mode === 'signIn' ? 'New here?' : 'Already have an account?'}{' '}
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode(mode === 'signIn' ? 'signUp' : 'signIn')
                  setError('')
                }}
              >
                {mode === 'signIn' ? 'Create account' : 'Sign in'}
              </button>
            </p>

            <form onSubmit={submit} noValidate className="space-y-4">
              <div className="relative">
                <Mail className="pointer-events-none absolute bottom-[1.12rem] left-5 text-ink-muted" size={19} />
                <label className="field-label" htmlFor="auth-email">
                  Email address
                </label>
                <input
                  id="auth-email"
                  className="field pl-13"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  placeholder="you@college.edu"
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>

              {method === 'password' ? (
                <div className="relative">
                  <button
                    type="button"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible(!visible)}
                    className="absolute right-1 bottom-1 grid size-12 place-items-center text-ink-muted"
                  >
                    {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                  <label className="field-label" htmlFor="auth-password">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    className="field pr-14"
                    type={visible ? 'text' : 'password'}
                    minLength={6}
                    autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    placeholder="At least 6 characters"
                    onChange={(event) => {
                      setPassword(event.target.value)
                      if (error) setError('')
                    }}
                  />
                </div>
              ) : null}

              {error ? (
                <p
                  role="alert"
                  className="rounded-2xl bg-coral-wash px-4 py-3 text-[0.875rem] font-semibold text-coral-deep"
                >
                  {error}
                </p>
              ) : null}

              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy ? (
                  <Loader2 size={16} className="motion-safe:animate-[spin_1s_steps(8)_infinite]" />
                ) : (
                  <>
                    {method === 'link' ? 'Send email link' : mode === 'signUp' ? 'Create account' : 'Sign in'}
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </form>

            <button
              type="button"
              disabled={busy}
              className="mx-auto mt-2 flex h-11 items-center gap-2 text-sm font-bold underline-offset-4 hover:underline"
              onClick={() => {
                setVisible(false)
                setMethod(method === 'link' ? 'password' : 'link')
                setError('')
              }}
            >
              {method === 'link' ? <KeyRound size={16} /> : <Mail size={16} />}
              {method === 'link' ? 'Use a password' : 'Email me a link'}
            </button>
          </>
        ) : (
          <p className="rounded-2xl bg-mist px-4 py-4 text-[0.875rem] leading-relaxed text-ink-muted">
            Sign-in isn't set up in this build, so everything stays on this device. All of it still works.
          </p>
        )}

        <div className="auth-divider" aria-hidden>
          or
        </div>
        <button
          type="button"
          className="btn auth-demo"
          disabled={busy}
          onClick={() => {
            startDemo()
            navigate('/', { replace: true })
          }}
        >
          <Play size={16} fill="currentColor" />
          Explore sample data
        </button>
      </section>
    </Frame>
  )
}

function Frame({ children }: { children: ReactNode }) {
  const [explaining, setExplaining] = useState(false)
  return (
    <div className="scroll-region h-full">
      <div className="auth-frame">
        <header>
          <Wordmark size="lg" />
          <button type="button" className="btn-outline-light" onClick={() => setExplaining(true)}>
            How it works <ArrowUpRight size={17} />
          </button>
        </header>
        <main>
          <div className="auth-poster">
            <LedPoster
              className="auth-map"
              tag="Sem 2026"
              lines={['Can I skip today', 'Classes left']}
              frames={[
                { value: '9', caption: 'Skips left' },
                { value: '75%', caption: 'Your target' },
                { value: '28', caption: 'Classes left' }
              ]}
            />
            <h1 className="display">
              Know what
              <br />
              <span className="text-snow-faint">you can miss.</span>
            </h1>
            <p>
              Every subject as a line on a map. How many classes are left, how many you can skip, and where you
              stand right now.
            </p>
          </div>
          <div className="auth-panel">{children}</div>
        </main>
      </div>
      <Sheet open={explaining} onClose={() => setExplaining(false)} title="How it works">
        <ol className="divide-y divide-line">
          {[
            {
              icon: Layers,
              title: 'Set up your subjects',
              text: 'Choose your class days and an attendance target for each subject.'
            },
            {
              icon: CheckCheck,
              title: 'Mark your classes',
              text: 'Mark each class present, absent, cancelled or a holiday. Only present and absent count.'
            },
            {
              icon: CalendarDays,
              title: 'Check your margin',
              text: 'See how many classes you can miss or how many to attend in a row. Missed a check-in? Fill it in on the calendar.'
            }
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-4 py-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-violet text-night">
                <Icon size={20} />
              </span>
              <div>
                <h3 className="font-extrabold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="btn-primary w-full" onClick={() => setExplaining(false)}>
          Got it
        </button>
      </Sheet>
    </div>
  )
}
