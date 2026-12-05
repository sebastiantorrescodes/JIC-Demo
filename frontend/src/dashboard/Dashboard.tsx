import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { api, ApiError, session } from '../api.ts'
import type { Application, AuditEntry, Consent, EstimatesResponse, RecordSummary, Source, User } from '../api.ts'
import { DemoRibbon, Icon, Spinner, SlateLogo } from '../components/ui.tsx'
import { ActivityTab, ApplicationsTab, EstimatesTab, InfoTab, OverviewTab, PermissionsTab, SourcesTab } from './tabs.tsx'

export interface DashboardData {
  user: User
  records: RecordSummary[]
  sources: Source[]
  applications: Application[]
  consents: Consent[]
  audit: AuditEntry[]
  estimates: EstimatesResponse
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'estimates', label: 'Benefit estimates', icon: 'estimates' },
  { id: 'info', label: 'My information', icon: 'id' },
  { id: 'sources', label: 'Data sources', icon: 'link' },
  { id: 'applications', label: 'Applications', icon: 'file' },
  { id: 'permissions', label: 'Permissions', icon: 'shield' },
  { id: 'activity', label: 'Activity', icon: 'activity' },
] as const
export type TabId = (typeof TABS)[number]['id']

export default function Dashboard() {
  const [signedIn, setSignedIn] = useState(!!session.get())
  const [data, setData] = useState<DashboardData | null>(null)
  const [tab, setTab] = useState<TabId>('overview')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [me, sources, applications, consents, audit, estimates] = await Promise.all([
        api<{ user: User; records: RecordSummary[] }>('/me', { auth: 'session' }),
        api<Source[]>('/me/sources', { auth: 'session' }),
        api<Application[]>('/me/applications', { auth: 'session' }),
        api<Consent[]>('/me/consents', { auth: 'session' }),
        api<AuditEntry[]>('/me/audit', { auth: 'session' }),
        api<EstimatesResponse>('/me/estimates', { auth: 'session' }),
      ])
      setData({ ...me, sources, applications, consents, audit, estimates })
      setError('')
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setSignedIn(false)
      else setError(e instanceof Error ? e.message : 'Could not load dashboard')
    }
  }, [])

  useEffect(() => {
    if (!signedIn) return
    const first = setTimeout(load, 0)
    // Keep statuses / activity fresh while presenting.
    const t = setInterval(load, 5000)
    return () => {
      clearTimeout(first)
      clearInterval(t)
    }
  }, [signedIn, load])

  if (!signedIn) return <SignIn onDone={() => setSignedIn(true)} />

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <DemoRibbon />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link to="/">
            <SlateLogo />
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/gov" className="text-slate-600 hover:text-ink">Benefits portal ↗</Link>
            {data && (
              <span className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">
                  {data.user.full_name.split(' ').map((p) => p[0]).join('')}
                </span>
                <span className="hidden font-medium sm:inline">{data.user.full_name}</span>
              </span>
            )}
            <button
              onClick={() => {
                session.clear()
                setData(null)
                setSignedIn(false)
              }}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Sign out"
              title="Sign out"
            >
              <Icon name="logout" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-6 py-8 md:grid-cols-[200px_1fr]">
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {TABS.map((t) => {
            const badge =
              t.id === 'permissions' ? data?.consents.filter((c) => c.status === 'active').length : t.id === 'applications' ? data?.applications.length : 0
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                  tab === t.id ? 'bg-white text-ink shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white/70'
                }`}
              >
                <Icon name={t.icon} className={`h-4 w-4 ${tab === t.id ? 'text-brand-600' : ''}`} />
                <span className="flex-1">{t.label}</span>
                {!!badge && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{badge}</span>}
              </button>
            )
          })}
        </nav>

        <main className="min-w-0">
          {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {!data ? (
            <div className="flex justify-center py-24 text-brand-600">
              <Spinner className="h-8 w-8" />
            </div>
          ) : (
            <div key={tab} className="animate-rise">
              {tab === 'overview' && <OverviewTab data={data} go={setTab} />}
              {tab === 'estimates' && (
                <EstimatesTab
                  data={data}
                  onUpdate={(estimates) => setData((prev) => (prev ? { ...prev, estimates } : prev))}
                />
              )}
              {tab === 'info' && <InfoTab data={data} />}
              {tab === 'sources' && <SourcesTab data={data} />}
              {tab === 'applications' && <ApplicationsTab data={data} />}
              {tab === 'permissions' && <PermissionsTab data={data} reload={load} />}
              {tab === 'activity' && <ActivityTab data={data} />}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('maria@example.com')
  const [password, setPassword] = useState('slate-demo')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const r = await api<{ session_token: string }>('/connect/login', { body: { email, password } })
      session.set(r.session_token)
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in')
      setBusy(false)
    }
  }

  const input = 'mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100'
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <DemoRibbon />
      <div className="flex justify-center px-4 pt-24">
        <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-xl ring-1 ring-black/5">
          <SlateLogo />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-600">See where your information is shared and stay in control.</p>
          <label className="mt-6 block text-sm font-medium">
            Email
            <input className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="mt-4 block text-sm font-medium">
            Password
            <input type="password" className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <button
            disabled={busy}
            className="mt-6 flex w-full justify-center rounded-xl bg-brand-600 px-4 py-3.5 text-[15px] font-semibold text-white hover:bg-brand-700"
          >
            {busy ? <Spinner /> : 'Sign in'}
          </button>
          <p className="mt-4 text-center text-xs text-slate-500">Demo account prefilled</p>
        </form>
      </div>
    </div>
  )
}
