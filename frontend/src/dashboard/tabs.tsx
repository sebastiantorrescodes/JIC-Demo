import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router'
import { api, fmtDate, fmtDateTime, money, timeAgo } from '../api.ts'
import type {
  Application,
  AuditEntry,
  Consent,
  EstimateAnswers,
  EstimateFactor,
  EstimateQuestionKey,
  EstimatesResponse,
  RecordSummary,
} from '../api.ts'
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

      <Card className="mt-6 flex flex-col gap-4 bg-brand-50 ring-brand-200 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-900">See which benefits you may qualify for</p>
          <p className="mt-0.5 text-sm text-brand-900/80">
            Private, plain-language estimates based on your records — never shared with agencies.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => go('estimates')}
            className="whitespace-nowrap rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            View benefit estimates
          </button>
          <Link
            to="/gov"
            className="whitespace-nowrap rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100/50"
          >
            Benefits portal ↗
          </Link>
        </div>
      </Card>
    </>
  )
}

/* ---------- Benefit estimates (applicant-only) ---------- */

export function EstimatesTab({
  data,
  onUpdate,
}: {
  data: DashboardData
  onUpdate: (next: EstimatesResponse) => void
}) {
  const { programs, answers } = data.estimates
  const [selectedId, setSelectedId] = useState<string>(
    () => programs.find((p) => p.id === 'snap')?.id ?? programs[0]?.id ?? 'medicaid',
  )
  const [editingKey, setEditingKey] = useState<EstimateQuestionKey | null>(null)
  const [rentDraft, setRentDraft] = useState<string>(() =>
    answers.monthly_rent !== null ? String(answers.monthly_rent) : '',
  )
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const selected = programs.find((p) => p.id === selectedId) ?? programs[0]

  async function saveAnswer(patch: Partial<EstimateAnswers>) {
    setSaving(true)
    setSaveError('')
    try {
      const next = await api<EstimatesResponse>('/me/estimates/answers', {
        method: 'PUT',
        auth: 'session',
        body: patch,
      })
      onUpdate(next)
      setEditingKey(null)
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save answer')
    } finally {
      setSaving(false)
    }
  }

  function startEdit(key: EstimateQuestionKey) {
    setSaveError('')
    if (key === 'monthly_rent') {
      setRentDraft(answers.monthly_rent !== null ? String(answers.monthly_rent) : '')
    }
    setEditingKey(key)
  }

  function submitRent(e: FormEvent) {
    e.preventDefault()
    const parsed = Number(rentDraft)
    if (!rentDraft.trim() || Number.isNaN(parsed) || parsed < 0) {
      setSaveError('Enter a valid monthly rent amount.')
      return
    }
    void saveAnswer({ monthly_rent: Math.round(parsed * 100) / 100 })
  }

  if (!selected) return null

  return (
    <>
      <Title
        sub={
          <span className="inline-flex items-center gap-1.5">
            <Icon name="lock" className="h-3.5 w-3.5 flex-none text-slate-500" />
            <span>Private to you — nothing is shared with agencies unless you choose to apply.</span>
          </span>
        }
      >
        Benefit eligibility estimates
      </Title>

      <div className="grid gap-4 lg:grid-cols-3">
        {programs.map((p) => {
          const active = p.id === selected.id
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setSelectedId(p.id)
                setEditingKey(null)
                setSaveError('')
              }}
              className={`flex flex-col rounded-2xl bg-white p-5 text-left shadow-sm transition ${
                active ? 'ring-2 ring-brand-600' : 'ring-1 ring-slate-200 hover:ring-brand-300'
              }`}
            >
              <div>
                <h2 className="text-base font-semibold tracking-tight text-ink">{p.name}</h2>
                <p className="mt-0.5 text-xs text-slate-500">{p.purpose}</p>
              </div>

              <div className="mt-3.5">
                <Badge tone={p.status_tone}>{p.status_label}</Badge>
              </div>

              <div className="mt-3.5 flex gap-1.5" aria-hidden="true">
                {Array.from({ length: p.total_count }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      i < p.ready_count ? 'bg-brand-600' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs font-medium text-slate-500">{p.ready_label}</p>

              <p className="mt-2 flex-1 text-sm text-slate-700">{p.summary}</p>

              <span
                className={`mt-4 inline-flex items-center gap-1 text-xs font-semibold ${
                  active ? 'text-brand-700' : 'text-slate-600'
                }`}
              >
                {active ? (
                  <>Selected ↓</>
                ) : (
                  <>
                    View details <Icon name="arrow" className="h-3.5 w-3.5" />
                  </>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <Card className="mt-5 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-semibold tracking-tight">{selected.name} details</h3>
          <span className="text-xs text-slate-500">{selected.agency_name}</span>
        </div>

        {saveError && (
          <p className="border-b border-red-100 bg-red-50 px-5 py-2.5 text-xs text-red-700" role="alert">
            {saveError}
          </p>
        )}

        <ul className="divide-y divide-slate-100">
          {selected.factors.map((f) => (
            <FactorRow
              key={f.id}
              factor={f}
              isEditing={f.question_key !== null && editingKey === f.question_key}
              answers={answers}
              rentDraft={rentDraft}
              setRentDraft={setRentDraft}
              saving={saving}
              onStartEdit={startEdit}
              onCancelEdit={() => {
                setEditingKey(null)
                setSaveError('')
              }}
              onSaveAnswer={(patch) => void saveAnswer(patch)}
              onSubmitRent={submitRent}
            />
          ))}
        </ul>

        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">{selected.footer_note}</p>
          <Link
            to={`/gov/apply/${selected.id}`}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Apply on Benefits Portal <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </Card>
    </>
  )
}

function FactorRow({
  factor,
  isEditing,
  answers,
  rentDraft,
  setRentDraft,
  saving,
  onStartEdit,
  onCancelEdit,
  onSaveAnswer,
  onSubmitRent,
}: {
  factor: EstimateFactor
  isEditing: boolean
  answers: EstimateAnswers
  rentDraft: string
  setRentDraft: (v: string) => void
  saving: boolean
  onStartEdit: (k: EstimateQuestionKey) => void
  onCancelEdit: () => void
  onSaveAnswer: (patch: Partial<EstimateAnswers>) => void
  onSubmitRent: (e: FormEvent) => void
}) {
  const iconStyle =
    factor.kind === 'question'
      ? 'bg-amber-50 text-amber-700'
      : factor.kind === 'agency'
        ? 'bg-slate-100 text-slate-500'
        : 'bg-brand-50 text-brand-700'

  return (
    <li className="px-5 py-3.5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <span className={`mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-lg sm:mt-0 ${iconStyle}`}>
            <Icon name={factor.icon} className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink">{factor.label}</p>
            <p className="text-xs text-slate-500">{factor.detail}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 pl-11 sm:pl-0">
          {(factor.kind === 'verified' || factor.kind === 'connected') && (
            <Badge tone="green">{factor.badge_label}</Badge>
          )}
          {factor.kind === 'agency' && <Badge tone="gray">{factor.badge_label}</Badge>}
          {factor.kind === 'self_reported' && factor.question_key && (
            <>
              <Badge tone="accent">{factor.badge_label}</Badge>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => onStartEdit(factor.question_key!)}
                  className="text-xs font-medium text-brand-700 hover:underline"
                >
                  Edit
                </button>
              )}
            </>
          )}
          {factor.kind === 'question' && factor.question_key && !isEditing && (
            <button
              type="button"
              onClick={() => onStartEdit(factor.question_key!)}
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200 transition hover:bg-amber-100"
            >
              Answer now <Icon name="arrow" className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {isEditing && factor.question_key === 'shared_meals' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 pl-11">
          <button
            type="button"
            disabled={saving}
            onClick={() => onSaveAnswer({ shared_meals: 'yes' })}
            className="rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            Yes, we share meals
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSaveAnswer({ shared_meals: 'no' })}
            className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-60"
          >
            No, separate meals
          </button>
          {answers.shared_meals !== null && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onSaveAnswer({ shared_meals: null })}
              className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-ink"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={onCancelEdit}
            className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-ink"
          >
            Cancel
          </button>
        </div>
      )}

      {isEditing && factor.question_key === 'monthly_rent' && (
        <form onSubmit={onSubmitRent} className="mt-3 flex flex-wrap items-center gap-2 pl-11">
          <label className="relative flex items-center">
            <span className="pointer-events-none absolute left-3 text-xs text-slate-500">$</span>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="1180"
              value={rentDraft}
              onChange={(e) => setRentDraft(e.target.value)}
              aria-label="Monthly rent in dollars"
              className="w-32 rounded-xl border border-slate-300 py-1.5 pl-6 pr-3 text-sm outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
              autoFocus
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            Save
          </button>
          {answers.monthly_rent !== null && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onSaveAnswer({ monthly_rent: null })}
              className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-ink"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={onCancelEdit}
            className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-ink"
          >
            Cancel
          </button>
        </form>
      )}

      {isEditing && factor.question_key === 'utilities_separate' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 pl-11">
          <button
            type="button"
            disabled={saving}
            onClick={() => onSaveAnswer({ utilities_separate: 'yes' })}
            className="rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            Yes, paid separately
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSaveAnswer({ utilities_separate: 'included' })}
            className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-60"
          >
            Included in rent
          </button>
          {answers.utilities_separate !== null && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onSaveAnswer({ utilities_separate: null })}
              className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-ink"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={onCancelEdit}
            className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-ink"
          >
            Cancel
          </button>
        </div>
      )}
    </li>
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
