import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { api, ApiError, session } from '../api.ts'
import type { ConnectSession, ScopeId, User, VerifiedItem } from '../api.ts'
import { Icon, Spinner, SlateLogo, SlateMark } from '../components/ui.tsx'

type Step = 'loading' | 'intro' | 'login' | 'review' | 'consent' | 'verifying' | 'success' | 'error'

const PROGRESS: Step[] = ['intro', 'login', 'review', 'consent', 'verifying', 'success']

interface Props {
  linkToken: string
  onSuccess: (publicToken: string) => void
  onClose: () => void
}

export default function ConnectModal({ linkToken, onSuccess, onClose }: Props) {
  const [step, setStep] = useState<Step>('loading')
  const [info, setInfo] = useState<ConnectSession | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [selected, setSelected] = useState<Set<ScopeId>>(new Set())
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ public_token: string; verified: VerifiedItem[] } | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const s = await api<ConnectSession>(`/connect/session?link_token=${encodeURIComponent(linkToken)}`)
        let me: User | null = null
        if (session.get()) {
          me = await api<{ user: User }>('/me', { auth: 'session' })
            .then((r) => r.user)
            .catch(() => null)
        }
        if (cancelled) return
        setInfo(s)
        setUser(me)
        setSelected(new Set(s.scopes.map((x) => x.id)))
        setStep('intro')
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Something went wrong')
        setStep('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [linkToken])

  const progressIndex = PROGRESS.indexOf(step === 'loading' ? 'intro' : step)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Slate Connect"
        className="animate-rise relative flex h-[640px] max-h-[calc(100vh-2rem)] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl bg-white font-sans shadow-2xl ring-1 ring-black/5"
      >
        <header className="flex items-center justify-between px-6 pt-5">
          {step !== 'intro' && step !== 'loading' && step !== 'verifying' && step !== 'success' && step !== 'error' ? (
            <button
              className="-ml-2 rounded-full p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => setStep(step === 'consent' ? 'review' : step === 'review' && !user ? 'login' : 'intro')}
              aria-label="Back"
            >
              <Icon name="back" />
            </button>
          ) : (
            <span className="w-9" />
          )}
          <div className="flex gap-1.5">
            {PROGRESS.map((p, i) => (
              <span
                key={p}
                className={`h-1.5 rounded-full transition-all ${i <= progressIndex ? 'w-5 bg-brand-600' : 'w-1.5 bg-slate-200'}`}
              />
            ))}
          </div>
          <button className="-mr-2 rounded-full p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col px-6 pb-6 pt-4">
          {step === 'loading' && (
            <div className="flex flex-1 items-center justify-center text-brand-600">
              <Spinner className="h-8 w-8" />
            </div>
          )}
          {step === 'error' && <ErrorStep message={error} onClose={onClose} />}
          {info && step === 'intro' && <Intro info={info} onNext={() => setStep(user ? 'review' : 'login')} />}
          {info && step === 'login' && (
            <Login
              onDone={(u) => {
                setUser(u)
                setStep('review')
              }}
            />
          )}
          {info && user && step === 'review' && (
            <Review
              info={info}
              user={user}
              selected={selected}
              setSelected={setSelected}
              onSwitchUser={() => {
                session.clear()
                setUser(null)
                setStep('login')
              }}
              onNext={() => setStep('consent')}
            />
          )}
          {info && step === 'consent' && (
            <Consent
              info={info}
              selected={selected}
              onAuthorize={() => {
                setError('')
                setStep('verifying')
              }}
            />
          )}
          {info && step === 'verifying' && (
            <Verifying
              info={info}
              linkToken={linkToken}
              selected={selected}
              onDone={(r) => {
                setResult(r)
                setStep('success')
              }}
              onError={(msg) => {
                setError(msg)
                setStep('error')
              }}
            />
          )}
          {info && result && step === 'success' && (
            <Success info={info} verified={result.verified} onContinue={() => onSuccess(result.public_token)} />
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- Steps ---------- */

function PrimaryButton({ children, disabled, onClick, type = 'button' }: {
  children: ReactNode
  disabled?: boolean
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-[15px] font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      {children}
    </button>
  )
}

function Intro({ info, onNext }: { info: ConnectSession; onNext: () => void }) {
  return (
    <>
      <div className="flex flex-1 flex-col items-center pt-6 text-center">
        <div className="flex items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gov-700 text-white shadow-md">
            <Icon name="building" className="h-8 w-8" />
          </div>
          <div className="-ml-3 rounded-2xl bg-white p-1 shadow-md">
            <SlateMark className="h-14 w-14" />
          </div>
        </div>
        <h2 className="mt-6 text-2xl font-semibold leading-tight tracking-tight">
          <span className="text-brand-700">{info.agency.name}</span> uses Slate to verify your information
        </h2>
        <ul className="mt-8 space-y-5 text-left">
          <Bullet icon="shield" title="Verified at the source">
            Slate confirms your records directly with trusted agencies and providers. No document uploads.
          </Bullet>
          <Bullet icon="eye" title="You choose what to share">
            {info.agency.short} only receives the categories you approve.
          </Bullet>
          <Bullet icon="undo" title="Revoke anytime">
            Manage and revoke access from your Slate dashboard.
          </Bullet>
        </ul>
      </div>
      <p className="mb-3 text-center text-xs text-slate-500">
        Slate doesn't decide eligibility. That decision stays with {info.agency.short}.
      </p>
      <PrimaryButton onClick={onNext}>Continue</PrimaryButton>
    </>
  )
}

function Bullet({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-sm text-slate-600">{children}</span>
      </span>
    </li>
  )
}

function Login({ onDone }: { onDone: (u: User) => void }) {
  const [email, setEmail] = useState('maria@example.com')
  const [password, setPassword] = useState('slate-demo')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await api<{ session_token: string; user: User }>('/connect/login', { body: { email, password } })
      session.set(r.session_token)
      onDone(r.user)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col">
      <div className="flex-1">
        <SlateLogo />
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">Sign in to Slate</h2>
        <p className="mt-1 text-sm text-slate-600">Use your Slate account to share your verified records.</p>
        <label className="mt-6 block text-sm font-medium">
          Email
          <input
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Password
          <input
            type="password"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Demo account prefilled (fictional citizen "Maria Alvarez").
        </p>
      </div>
      <p className="mb-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
        <Icon name="lock" className="h-3.5 w-3.5" /> Your credentials are never shared with the agency
      </p>
      <PrimaryButton type="submit" disabled={busy}>
        {busy ? <Spinner /> : 'Sign in'}
      </PrimaryButton>
    </form>
  )
}

function Review({ info, user, selected, setSelected, onSwitchUser, onNext }: {
  info: ConnectSession
  user: User
  selected: Set<ScopeId>
  setSelected: (s: Set<ScopeId>) => void
  onSwitchUser: () => void
  onNext: () => void
}) {
  function toggle(id: ScopeId) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
          <span>
            Signed in as <span className="font-semibold">{user.full_name}</span>
          </span>
          <button className="text-brand-700 hover:underline" onClick={onSwitchUser}>
            Not you?
          </button>
        </div>
        <h2 className="mt-5 text-xl font-semibold tracking-tight">
          {info.agency.short} is requesting access to
        </h2>
        <p className="mt-1 text-sm text-slate-600">Turn off anything you'd rather provide another way.</p>
        <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200">
          {info.scopes.map((s) => {
            const on = selected.has(s.id)
            return (
              <li key={s.id} className="flex gap-3 px-4 py-3">
                <span className={`mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl ${on ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-400'}`}>
                  <Icon name={s.icon} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{s.label}</span>
                    {s.required && <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Required</span>}
                  </div>
                  <p className="text-xs text-slate-500">{s.reason}</p>
                  {s.source && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-brand-700">
                      <Icon name="link" className="h-3.5 w-3.5" /> {s.source.name}
                    </p>
                  )}
                </div>
                <button
                  role="switch"
                  aria-checked={on}
                  aria-label={`Share ${s.label}`}
                  disabled={s.required}
                  onClick={() => toggle(s.id)}
                  className={`relative mt-1 h-6 w-10 flex-none rounded-full transition ${on ? 'bg-brand-600' : 'bg-slate-300'} disabled:opacity-60`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="pt-4">
        <PrimaryButton onClick={onNext} disabled={selected.size === 0}>
          Continue
        </PrimaryButton>
      </div>
    </>
  )
}

function Consent({ info, selected, onAuthorize }: { info: ConnectSession; selected: Set<ScopeId>; onAuthorize: () => void }) {
  const [agreed, setAgreed] = useState(false)
  const chosen = info.scopes.filter((s) => selected.has(s.id))
  const withheld = info.scopes.filter((s) => !selected.has(s.id))
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <h2 className="text-xl font-semibold tracking-tight">Review and authorize</h2>
        <p className="mt-1 text-sm text-slate-600">
          Slate will verify these records and share them with <span className="font-medium text-ink">{info.agency.name}</span> for your{' '}
          {info.agency.program} application.
        </p>
        <div className="mt-5 rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Will be shared</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {chosen.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-800">
                <Icon name="check" className="h-3.5 w-3.5" /> {s.label}
              </span>
            ))}
          </div>
          {withheld.length > 0 && (
            <>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Not shared</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {withheld.map((s) => (
                  <span key={s.id} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-500 line-through">
                    {s.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
          <li className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 flex-none text-brand-600" /> Access is limited to this program and these categories.</li>
          <li className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 flex-none text-brand-600" /> Every access is logged in your Slate activity history.</li>
          <li className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 flex-none text-brand-600" /> You can revoke future access at any time. Data already received by the agency is governed by its records policy.</li>
        </ul>
      </div>
      <label className="mt-4 flex cursor-pointer gap-3 rounded-xl bg-slate-50 p-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 flex-none accent-brand-600"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>
          I authorize Slate to share the information above with {info.agency.name}.
        </span>
      </label>
      <div className="pt-4">
        <PrimaryButton onClick={onAuthorize} disabled={!agreed}>
          <Icon name="lock" className="h-4 w-4" /> Authorize and share
        </PrimaryButton>
      </div>
    </>
  )
}

const STEP_MS = 650

function Verifying({ info, linkToken, selected, onDone, onError }: {
  info: ConnectSession
  linkToken: string
  selected: Set<ScopeId>
  onDone: (r: { public_token: string; verified: VerifiedItem[] }) => void
  onError: (msg: string) => void
}) {
  // One row per distinct source backing the selected scopes.
  const rows = useMemo(() => {
    const m = new Map<string, { name: string; labels: string[] }>()
    for (const s of info.scopes) {
      if (!selected.has(s.id) || !s.source) continue
      const row = m.get(s.source.id) ?? { name: s.source.name, labels: [] }
      row.labels.push(s.label)
      m.set(s.source.id, row)
    }
    return [...m.values()]
  }, [info, selected])

  const [done, setDone] = useState(0)
  // The link token is single-use, so never send consent twice (StrictMode re-runs effects).
  const consentCall = useRef<Promise<{ public_token: string; verified: VerifiedItem[] }> | null>(null)

  useEffect(() => {
    let cancelled = false
    consentCall.current ??= api<{ public_token: string; verified: VerifiedItem[] }>('/connect/consent', {
      auth: 'session',
      body: { link_token: linkToken, scopes: [...selected] },
    })
    const apiCall = consentCall.current
    const timers = rows.map((_, i) => setTimeout(() => !cancelled && setDone(i + 1), STEP_MS * (i + 1)))
    const animation = new Promise((r) => setTimeout(r, STEP_MS * rows.length + 250))
    Promise.all([apiCall, animation])
      .then(([r]) => !cancelled && onDone(r))
      .catch((e) => !cancelled && onError(e instanceof Error ? e.message : 'Verification failed'))
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
    // Run exactly once when this step mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex flex-1 flex-col">
      <h2 className="text-xl font-semibold tracking-tight">Verifying your records</h2>
      <p className="mt-1 text-sm text-slate-600">Slate is checking each record with its authoritative source.</p>
      <ul className="mt-6 space-y-3">
        {rows.map((r, i) => {
          const state = i < done ? 'done' : i === done ? 'active' : 'pending'
          return (
            <li
              key={r.name}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition ${state === 'done' ? 'border-brand-200 bg-brand-50/60' : 'border-slate-200'}`}
            >
              <span className="flex h-8 w-8 flex-none items-center justify-center">
                {state === 'done' ? (
                  <span className="animate-pop flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Icon name="check" className="h-4 w-4" />
                  </span>
                ) : state === 'active' ? (
                  <Spinner className="h-6 w-6 text-brand-600" />
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                )}
              </span>
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${state === 'pending' ? 'text-slate-400' : ''}`}>{r.name}</p>
                <p className="text-xs text-slate-500">{r.labels.join(' · ')}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-auto flex items-center justify-center gap-1.5 text-xs text-slate-500">
        <Icon name="lock" className="h-3.5 w-3.5" /> Encrypted in transit · Simulated sources for demo
      </p>
    </div>
  )
}

function Success({ info, verified, onContinue }: { info: ConnectSession; verified: VerifiedItem[]; onContinue: () => void }) {
  const reused = verified.filter((v) => v.reused).length
  return (
    <>
      <div className="flex flex-1 flex-col items-center pt-6 text-center">
        <span className="animate-pop flex h-20 w-20 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30">
          <Icon name="check" className="h-10 w-10" />
        </span>
        <h2 className="mt-6 text-2xl font-semibold tracking-tight">You're verified</h2>
        <p className="mt-1 text-sm text-slate-600">
          {verified.length} {verified.length === 1 ? 'category' : 'categories'} shared with {info.agency.short}
          {reused > 0 && <> · {reused} reused from your earlier verification</>}
        </p>
        <ul className="mt-6 w-full divide-y divide-slate-100 rounded-2xl border border-slate-200 text-left">
          {verified.map((v) => (
            <li key={v.scope} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-sm font-medium">{v.label}</span>
              <span className="truncate text-xs text-slate-500">{v.source_name}</span>
            </li>
          ))}
        </ul>
      </div>
      <PrimaryButton onClick={onContinue}>
        Continue to {info.agency.short} <Icon name="arrow" className="h-4 w-4" />
      </PrimaryButton>
    </>
  )
}

function ErrorStep({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Icon name="x" className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold">Something went wrong</h2>
        <p className="mt-1 text-sm text-slate-600">{message}</p>
      </div>
      <PrimaryButton onClick={onClose}>Close</PrimaryButton>
    </>
  )
}
