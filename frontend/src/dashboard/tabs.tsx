import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { api, fmtDate, fmtDateTime, money, timeAgo } from '../api.ts'
import type { Application, AuditEntry, Consent, RecordSummary } from '../api.ts'
import { Badge, Icon, Spinner } from '../components/ui.tsx'
import type { DashboardData, TabId } from './Dashboard.tsx'

const SCOPE_ICON: Record<string, string> = {
  identity: 'id',
  residency: 'home',
  household: 'users',
  employment: 'briefcase',
  income: 'dollar',
  tax: 'file',
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
}

function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
      {sub && <p className="mt-1 text-sm text-slate-600">{sub}</p>}
    </div>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <Card className="py-10 text-center text-sm text-slate-500">{children}</Card>
}

/* ---------- Overview ---------- */

export function OverviewTab({ data, go }: { data: DashboardData; go: (t: TabId) => void }) {
  const verified = data.records.filter((r) => r.status === 'verified')
  const active = data.consents.filter((c) => c.status === 'active')
  const first = data.user.full_name.split(' ')[0]
  return (
    <>
      <Title sub="Verify once. Apply everywhere.">Hi, {first}</Title>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Verified categories" value={`${verified.length}/${data.records.length}`} onClick={() => go('info')} />
        <Stat label="Applications" value={data.applications.length} onClick={() => go('applications')} />
        <Stat label="Active permissions" value={active.length} onClick={() => go('permissions')} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Verification status</h2>
          <ul className="mt-3 space-y-2">
            {data.records.map((r) => (
              <li key={r.scope} className="flex items-center gap-3 text-sm">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${r.status === 'verified' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-400'}`}>
                  <Icon name={SCOPE_ICON[r.scope]} className="h-4 w-4" />
                </span>
                <span className="flex-1 font-medium">{r.label}</span>
                {r.status === 'verified' ? <Badge tone="green">✓ Verified</Badge> : <Badge>Not yet verified</Badge>}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent activity</h2>
            <button className="text-sm text-brand-700 hover:underline" onClick={() => go('activity')}>
              View all
            </button>
          </div>
          {data.audit.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No activity yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.audit.slice(0, 5).map((e) => (
                <li key={e.id} className="text-sm">
                  <p>{describe(e)}</p>
                  <p className="text-xs text-slate-500">{timeAgo(e.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {data.applications.length === 0 && (
        <Card className="mt-6 flex items-center justify-between gap-4 bg-brand-50 ring-brand-200">
          <p className="text-sm text-brand-900">You haven't applied to any programs with Slate yet.</p>
          <Link to="/gov" className="whitespace-nowrap rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            Find benefits
          </Link>
        </Card>
      )}
    </>
  )
}

function Stat({ label, value, onClick }: { label: string; value: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-2xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 transition hover:ring-brand-300">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
    </button>
  )
}

/* ---------- My information ---------- */

const FIELD_LABELS: Record<string, string> = {
  full_name: 'Name',
  date_of_birth: 'Date of birth',
  ssn_last4: 'SSN',
  id_document: 'ID document',
  street: 'Street',
  city: 'City',
  state: 'State',
  zip: 'ZIP',
  resident_since: 'Resident since',
  size: 'Household size',
  employer: 'Employer',
  job_title: 'Job title',
  status: 'Status',
  start_date: 'Start date',
  monthly_gross: 'Monthly gross income',
  annual_gross: 'Annual gross income',
  pay_frequency: 'Pay frequency',
  tax_year: 'Tax year',
  adjusted_gross_income: 'Adjusted gross income',
  filing_status: 'Filing status',
  dependents: 'Dependents',
}

function fmtValue(key: string, v: unknown): ReactNode {
  if (key === 'ssn_last4') return `•••-••-${v}`
  if (['monthly_gross', 'annual_gross', 'adjusted_gross_income'].includes(key)) return money(v)
  if (['date_of_birth', 'resident_since', 'start_date'].includes(key)) return fmtDate(`${v}T12:00:00`)
  return String(v)
}

function RecordCard({ r }: { r: RecordSummary }) {
  const entries = Object.entries(r.data ?? {}).filter(([k]) => k !== 'members')
  const members = (r.data?.members as { name: string; relationship: string; age: number }[] | undefined) ?? []
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Icon name={SCOPE_ICON[r.scope]} className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold">{r.label}</h2>
            <p className="text-xs text-slate-500">{r.source_name}</p>
          </div>
        </div>
        {r.status === 'verified' ? <Badge tone="green">✓ Verified {timeAgo(r.verified_at)}</Badge> : <Badge>Not yet verified</Badge>}
      </div>
      {r.status === 'verified' ? (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {entries.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-slate-500">{FIELD_LABELS[k] ?? k}</dt>
              <dd className="font-medium">{fmtValue(k, v)}</dd>
            </div>
          ))}
          {members.length > 0 && (
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Members</dt>
              <dd className="font-medium">{members.map((m) => `${m.name} (${m.relationship}, ${m.age})`).join(' · ')}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-4 text-sm text-slate-500">
          Available from {r.source_name}. It will be verified the first time you share it with an agency.
        </p>
      )}
    </Card>
  )
}

export function InfoTab({ data }: { data: DashboardData }) {
  return (
    <>
      <Title sub="Your records as verified by their authoritative sources. Agencies only see what you authorize.">
        My information
      </Title>
      <Card className="mb-4">
        <div className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Name</p>
            <p className="font-medium">{data.user.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="font-medium">{data.user.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Slate member since</p>
            <p className="font-medium">{fmtDate(data.user.created_at)}</p>
          </div>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {data.records.map((r) => (
          <RecordCard key={r.scope} r={r} />
        ))}
      </div>
    </>
  )
}

/* ---------- Data sources ---------- */

export function SourcesTab({ data }: { data: DashboardData }) {
  return (
    <>
      <Title sub="Trusted, authoritative sources Slate verifies your records with.">Connected data sources</Title>
      <div className="space-y-3">
        {data.sources.map((s) => (
          <Card key={s.id} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Icon name="building" />
            </span>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">{s.name}</h2>
                <Badge>{s.kind}</Badge>
              </div>
              <p className="text-sm text-slate-600">{s.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {s.provides_labels.map((l) => (
                  <Badge key={l} tone="accent">{l}</Badge>
                ))}
              </div>
            </div>
            <div className="text-sm sm:text-right">
              {s.connected ? <Badge tone="green">● Connected</Badge> : <Badge>Not connected</Badge>}
              <p className="mt-1 text-xs text-slate-500">
                {s.last_verified_at ? `Last verified ${timeAgo(s.last_verified_at)}` : 'Not yet verified'}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}

/* ---------- Applications ---------- */

const STATUS_STEPS: { id: Application['status'] | 'decision'; label: string }[] = [
  { id: 'submitted', label: 'Submitted' },
  { id: 'under_review', label: 'Under review' },
  { id: 'decision', label: 'Decision' },
]

function statusIndex(s: Application['status']) {
  return s === 'submitted' ? 0 : s === 'under_review' ? 1 : 2
}

export function ApplicationsTab({ data }: { data: DashboardData }) {
  if (data.applications.length === 0)
    return (
      <>
        <Title>Applications</Title>
        <Empty>
          No applications yet. <Link to="/gov" className="text-brand-700 underline">Apply on the benefits portal</Link>.
        </Empty>
      </>
    )
  return (
    <>
      <Title sub="Applications you submitted using Slate-verified information.">Applications</Title>
      <div className="space-y-4">
        {data.applications.map((a) => {
          const idx = statusIndex(a.status)
          return (
            <Card key={a.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{a.agency.program}</h2>
                  <p className="text-sm text-slate-600">{a.agency.name}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-mono font-medium">#{a.confirmation_number}</p>
                  <p className="text-xs text-slate-500">Submitted {fmtDateTime(a.submitted_at)}</p>
                </div>
              </div>
              <ol className="mt-5 flex items-center">
                {STATUS_STEPS.map((s, i) => (
                  <li key={s.id} className="flex flex-1 items-center last:flex-none">
                    <span className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          i < idx ? 'bg-brand-600 text-white' : i === idx ? 'bg-brand-100 text-brand-800 ring-2 ring-brand-600' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {i < idx ? <Icon name="check" className="h-3.5 w-3.5" /> : i + 1}
                      </span>
                      <span className={`text-sm ${i <= idx ? 'font-medium' : 'text-slate-400'}`}>{s.label}</span>
                    </span>
                    {i < STATUS_STEPS.length - 1 && <span className={`mx-3 h-0.5 flex-1 ${i < idx ? 'bg-brand-600' : 'bg-slate-200'}`} />}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                Shared via Slate:
                {a.verified_scope_labels.map((l) => (
                  <Badge key={l} tone="green">{l}</Badge>
                ))}
              </div>
            </Card>
          )
        })}
      </div>
    </>
  )
}

/* ---------- Permissions ---------- */

export function PermissionsTab({ data, reload }: { data: DashboardData; reload: () => Promise<void> }) {
  const [confirming, setConfirming] = useState<Consent | null>(null)
  const active = data.consents.filter((c) => c.status === 'active')
  const revoked = data.consents.filter((c) => c.status === 'revoked')
  return (
    <>
      <Title sub="Agencies you've authorized to retrieve your verified information.">Data-sharing permissions</Title>
      {data.consents.length === 0 && <Empty>You haven't shared information with any agency yet.</Empty>}
      <div className="space-y-3">
        {active.map((c) => (
          <ConsentCard key={c.id} c={c} onRevoke={() => setConfirming(c)} />
        ))}
      </div>
      {revoked.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Revoked</h2>
          <div className="space-y-3 opacity-70">
            {revoked.map((c) => (
              <ConsentCard key={c.id} c={c} />
            ))}
          </div>
        </>
      )}
      {confirming && (
        <RevokeDialog
          consent={confirming}
          onCancel={() => setConfirming(null)}
          onDone={async () => {
            await reload()
            setConfirming(null)
          }}
        />
      )}
    </>
  )
}

function ConsentCard({ c, onRevoke }: { c: Consent; onRevoke?: () => void }) {
  return (
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">{c.agency.name}</h3>
          {c.status === 'active' ? <Badge tone="green">Active</Badge> : <Badge tone="red">Revoked</Badge>}
        </div>
        <p className="text-sm text-slate-600">{c.agency.program}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {c.scope_labels.map((l) => (
            <Badge key={l} tone="accent">{l}</Badge>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Granted {fmtDateTime(c.created_at)} · Accessed {c.access_count}× · Last access {timeAgo(c.last_accessed_at)}
          {c.revoked_at && <> · Revoked {fmtDateTime(c.revoked_at)}</>}
        </p>
      </div>
      {onRevoke && (
        <button onClick={onRevoke} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
          Revoke access
        </button>
      )}
    </Card>
  )
}

function RevokeDialog({ consent, onCancel, onDone }: { consent: Consent; onCancel: () => void; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function revoke() {
    setBusy(true)
    try {
      await api(`/me/consents/${consent.id}/revoke`, { method: 'POST', auth: 'session' })
      await onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not revoke')
      setBusy(false)
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div role="dialog" aria-modal="true" className="animate-rise w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Icon name="shield" />
        </span>
        <h2 className="mt-4 text-xl font-semibold">Revoke access for {consent.agency.short}?</h2>
        <p className="mt-2 text-sm text-slate-600">
          {consent.agency.name} will no longer be able to retrieve your {consent.scope_labels.join(', ').toLowerCase()} through Slate.
        </p>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Information the agency already received isn't deleted by revoking. It's kept under the agency's records policy. Revoking may
          affect pending applications that need re-verification.
        </p>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            Cancel
          </button>
          <button
            onClick={revoke}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {busy && <Spinner className="h-4 w-4" />} Revoke access
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Activity ---------- */

function describe(e: AuditEntry): string {
  const agency = e.agency?.short ?? 'An agency'
  const d = e.details as { scopes?: string[]; sources?: string[]; confirmation_number?: string }
  const scopes = d.scopes?.join(', ')
  switch (e.event) {
    case 'auth.login':
      return 'You signed in to Slate'
    case 'records.verified':
      return `Records verified with ${d.sources?.join(', ')}`
    case 'consent.granted':
      return `You authorized ${agency} to access: ${scopes}`
    case 'token.exchanged':
      return `${agency} connected to your authorization`
    case 'data.accessed':
      return `${agency} retrieved: ${scopes}`
    case 'data.access_denied':
      return `${agency} was blocked from retrieving your data (access revoked)`
    case 'application.submitted':
      return `Application submitted to ${agency} (#${d.confirmation_number})`
    case 'consent.revoked':
      return `You revoked ${agency}'s access`
    default:
      return e.event
  }
}

const EVENT_STYLE: Record<string, { icon: string; cls: string }> = {
  'auth.login': { icon: 'lock', cls: 'bg-slate-100 text-slate-600' },
  'records.verified': { icon: 'check', cls: 'bg-brand-50 text-brand-700' },
  'consent.granted': { icon: 'shield', cls: 'bg-brand-50 text-brand-700' },
  'token.exchanged': { icon: 'link', cls: 'bg-accent-50 text-accent' },
  'data.accessed': { icon: 'eye', cls: 'bg-accent-50 text-accent' },
  'data.access_denied': { icon: 'x', cls: 'bg-red-50 text-red-600' },
  'application.submitted': { icon: 'file', cls: 'bg-indigo-50 text-indigo-700' },
  'consent.revoked': { icon: 'undo', cls: 'bg-amber-50 text-amber-700' },
}

export function ActivityTab({ data }: { data: DashboardData }) {
  return (
    <>
      <Title sub="Every sign-in, consent, and data access is recorded here.">Consent & access history</Title>
      {data.audit.length === 0 ? (
        <Empty>No activity yet.</Empty>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-slate-100">
            {data.audit.map((e) => {
              const st = EVENT_STYLE[e.event] ?? { icon: 'activity', cls: 'bg-slate-100 text-slate-600' }
              return (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${st.cls}`}>
                    <Icon name={st.icon} className="h-4 w-4" />
                  </span>
                  <p className="flex-1 text-sm">{describe(e)}</p>
                  <span className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(e.created_at)}</span>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </>
  )
}
