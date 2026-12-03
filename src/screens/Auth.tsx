import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2, MailCheck, Rocket } from 'lucide-react'
import { Booting } from '../components/Booting'
import { Hero, LoopArrow } from '../components/Hero'
import { Paper } from '../components/Panel'
import { Wordmark } from '../components/Shell'
import { Stamp } from '../components/Stamp'
import { cn } from '../lib/cn'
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
          <div className="grid h-14 w-14 place-items-center rounded-full bg-lime text-night">
            <MailCheck size={22} strokeWidth={2} />
          </div>
          <h1 className="display mt-6 text-[2.3rem]">
            Check your <span className="display-light">inbox</span>
          </h1>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-muted">
            A sign-in link is on its way to <span className="font-bold text-ink">{sentTo}</span>. Open it
            in this browser to continue.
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
      <div className="relative px-2">
        <div className="mb-8">
          <Wordmark size="lg" />
        </div>
        <Hero
          title="Know what you can miss"
          lines={[{ text: 'Know what' }, { text: 'you can', light: true }, { text: 'miss.' }]}
          max={4.6}
        >
          <p className="mt-5 max-w-[13rem] text-[0.95rem] leading-relaxed text-snow-muted">
            Attendance, without the mental arithmetic. Mark what happened; Presently does the rest.
          </p>
        </Hero>
        <LoopArrow className="pointer-events-none absolute right-12 bottom-6 h-32 w-20 text-snow" />
        <Stamp
          text="Start"
          tone="violet"
          size={92}
          icon={<Rocket size={20} strokeWidth={2} />}
          className="absolute right-1 -bottom-10 z-20"
        />
      </div>

      <Paper bodyClassName="pt-14">
        {cloud ? (
          <>
            <div role="tablist" aria-label="Account action" className="flex items-center">
              {(
                [
                  ['signIn', 'Sign in'],
                  ['signUp', 'Create account']
                ] as const
              ).map(([key, label], index) => (
                <button
                  key={key}
                  role="tab"
                  type="button"
                  aria-selected={mode === key}
                  onClick={() => {
                    setMode(key)
                    setError('')
                  }}
                  className={cn(
                    'text-[1.05rem] font-semibold transition-colors',
                    index > 0 && 'ml-4 border-l border-line pl-4',
                    mode === key ? 'text-violet-deep italic' : 'text-ink hover:text-ink-muted'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} noValidate className="mt-6 space-y-5">
              <div>
                <label className="field-label" htmlFor="auth-email">
                  Email
                </label>
                <input
                  id="auth-email"
                  className="field"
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
                <div>
                  <label className="field-label" htmlFor="auth-password">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    className="field"
                    type="password"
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
                  className="rounded-2xl bg-coral-wash px-4 py-3 text-[0.86rem] font-semibold text-coral-deep"
                >
                  {error}
                </p>
              ) : null}

              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy ? (
                  <Loader2 size={16} className="motion-safe:animate-spin" />
                ) : (
                  <>
                    {method === 'link' ? 'Send link' : mode === 'signUp' ? 'Create account' : 'Sign in'}
                    <ArrowRight size={16} strokeWidth={2.4} />
                  </>
                )}
              </button>
            </form>

            <button
              type="button"
              className="mx-auto mt-4 block text-[0.88rem] font-semibold text-ink-muted underline-offset-4 hover:underline active:opacity-60"
              onClick={() => {
                setMethod(method === 'link' ? 'password' : 'link')
                setError('')
              }}
            >
              {method === 'link' ? 'Use a password' : 'Email me a link'}
            </button>
          </>
        ) : (
          <p className="rounded-2xl bg-mist px-4 py-4 text-[0.9rem] leading-relaxed text-ink-muted">
            No Supabase credentials in this build, so accounts and sync are off. Everything else works
            and stays on this device.
          </p>
        )}

        <div className="my-7 flex items-center gap-3">
          <span className="h-px flex-1 bg-line" />
          <span className="text-[0.82rem] text-ink-faint italic">or</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <button
          type="button"
          className="btn-secondary w-full"
          onClick={() => {
            startDemo()
            navigate('/', { replace: true })
          }}
        >
          Explore sample data
        </button>

        <p className="mt-7 text-center text-[0.82rem] text-ink-faint italic">Private to your account</p>
      </Paper>
    </Frame>
  )
}

/** Auth sits outside the app shell, so it owns its own scroll region. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="scroll-region h-full">
      <div
        className="mx-auto flex min-h-full w-full max-w-[28rem] flex-col justify-center px-3"
        style={{
          paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))'
        }}
      >
        {children}
      </div>
    </div>
  )
}
