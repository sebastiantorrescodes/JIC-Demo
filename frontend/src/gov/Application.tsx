import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, SCOPE_LABELS } from '../api.ts'
import type { AgencyData, Application as App, ScopeId } from '../api.ts'
import { Icon, Spinner, SlateMark } from '../components/ui.tsx'
import ConnectModal from '../connect/ConnectModal.tsx'
import GovLayout from './GovLayout.tsx'
import MedicaidApplication from './medicaid/MedicaidApplication.tsx'
import SnapApplication from './snap/SnapApplication.tsx'
import { DOC_EXAMPLES, DOC_LABELS, FIELDS, PROGRAMS } from './programs.ts'

type Meta = Partial<Record<ScopeId, { by: string; at: string }>>

export default function Application() {
  const { program: programId } = useParams()
  const program = PROGRAMS.find((p) => p.id === programId)
  const navigate = useNavigate()

  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [meta, setMeta] = useState<Meta>({})
  const [values, setValues] = useState<Record<string, string>>({ phone: '' })
  const [uploads, setUploads] = useState<Partial<Record<ScopeId, string>>>({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fields = useMemo(() => FIELDS.filter((f) => program?.scopes.includes(f.scope)), [program])

  if (!program) {
    return (
      <GovLayout>
        <p>
          Program not found. <Link className="text-gov-600 underline" to="/gov">Back to programs</Link>
        </p>
      </GovLayout>
    )
  }

  if (program.id === 'medicaid') {
    return <MedicaidApplication program={program} />
  }

  if (program.id === 'snap') {
    return <SnapApplication program={program} />
  }

  const verifiedScopes = Object.keys(meta) as ScopeId[]
  const missingDocs = program.scopes.filter((s) => !meta[s] && !uploads[s])

  async function openSlate() {
    setError('')
    setOpening(true)
    try {
      const r = await api<{ link_token: string }>('/agency/link-token', { body: { agency_id: program!.id } })
      setLinkToken(r.link_token)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start Slate')
    } finally {
      setOpening(false)
    }
  }

  async function onSlateSuccess(publicToken: string) {
    setLinkToken(null)
    try {
      // In production the agency's backend does these two calls server-to-server.
      const { access_token } = await api<{ access_token: string }>('/agency/exchange', { body: { public_token: publicToken } })
      const { data } = await api<{ data: AgencyData }>('/agency/data', { auth: access_token })
      const nextMeta: Meta = {}
      for (const [scope, rec] of Object.entries(data) as [ScopeId, Record<string, unknown>][]) {
        nextMeta[scope] = { by: String(rec._verified_by), at: String(rec._verified_at) }
      }
      const filled: Record<string, string> = {}
      for (const f of FIELDS) if (nextMeta[f.scope]) filled[f.key] = f.from(data)
      setAccessToken(access_token)
      setMeta(nextMeta)
      setValues((v) => {
        // Drop values from a previous connection for scopes no longer shared.
        const kept = Object.fromEntries(Object.entries(v).filter(([k]) => !FIELDS.some((f) => f.key === k && meta[f.scope])))
        return { ...kept, ...filled }
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not retrieve verified data')
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (missingDocs.length) {
      setError(`Please provide: ${missingDocs.map((s) => DOC_LABELS[s].toLowerCase()).join(', ')}.`)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const app = await api<App>('/agency/applications', {
        auth: accessToken ?? undefined,
        body: { agency_id: program!.id, form: values, uploaded_documents: Object.values(uploads) },
      })
      if (accessToken) sessionStorage.setItem(`gov_access_${app.id}`, accessToken)
      navigate(`/gov/confirmation/${app.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed')
      setSubmitting(false)
    }
  }

  const widthClass = { full: 'sm:col-span-6', half: 'sm:col-span-3', third: 'sm:col-span-2' }
  const groups = program.scopes.filter((s) => fields.some((f) => f.scope === s))

  return (
    <GovLayout>
      <nav className="text-sm text-gov-600">
        <Link to="/gov" className="underline">Programs</Link> <span className="text-slate-400">/</span> {program.name}
      </nav>
      <h1 className="mt-3 text-3xl font-bold text-gov-800">{program.name} application</h1>
      <p className="mt-1 text-slate-700">{program.agency}</p>

      {/* Slate integration */}
      {verifiedScopes.length === 0 ? (
        <section className="mt-6 flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-lg font-bold text-gov-800">Skip the paperwork</p>
            <p className="text-[15px] text-slate-700">
              Verify your identity, address, household, and income instantly with Slate. No uploads, and your
              application is filled in for you.
            </p>
          </div>
          <button
            type="button"
            onClick={openSlate}
            disabled={opening}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-brand-600 px-5 py-3 font-sans text-[15px] font-semibold text-white shadow hover:bg-brand-700"
          >
            {opening ? <Spinner /> : <SlateMark className="h-6 w-6" />}
            Connect with Slate
          </button>
        </section>
      ) : (
        <section className="mt-6 flex items-start gap-3 rounded-lg border border-brand-200 bg-brand-50 p-5">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-brand-600 text-white">
            <Icon name="check" className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <p className="font-bold text-brand-900">Verified information received from Slate</p>
            <p className="text-[15px] text-brand-900/80">
              {verifiedScopes.length} of {program.scopes.length} requested categories were verified at the source:{' '}
              {verifiedScopes.map((s) => SCOPE_LABELS[s]).join(', ')}. Verified fields are locked.
            </p>
          </div>
          <button type="button" onClick={openSlate} className="text-sm text-brand-700 underline">
            Reconnect
          </button>
        </section>
      )}

      {error && (
        <div className="mt-6 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-red-800" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="mt-8 space-y-10">
        {groups.map((scope) => (
          <fieldset key={scope}>
            <legend className="flex w-full items-center justify-between border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">
              {SCOPE_LABELS[scope]}
              {meta[scope] && (
                <span className="flex items-center gap-1.5 font-sans text-xs font-medium text-brand-700">
                  <SlateMark className="h-4 w-4" /> Verified by Slate · {meta[scope]!.by}
                </span>
              )}
            </legend>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-6">
              {fields
                .filter((f) => f.scope === scope)
                .map((f) => {
                  const locked = !!meta[f.scope]
                  return (
                    <label key={f.key} className={`block ${widthClass[f.width ?? 'half']}`}>
                      <span className="text-[15px] font-semibold">{f.label}</span>
                      <div className="relative mt-1">
                        <input
                          value={values[f.key] ?? ''}
                          readOnly={locked}
                          onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                          className={`w-full rounded border px-3 py-2.5 outline-none focus:ring-4 ${
                            locked
                              ? 'border-brand-300 bg-brand-50/70 pr-9 text-brand-900 focus:ring-brand-100'
                              : 'border-slate-500 focus:ring-gov-100'
                          }`}
                        />
                        {locked && <Icon name="check" className="absolute right-3 top-3 h-4 w-4 text-brand-600" />}
                      </div>
                    </label>
                  )
                })}
            </div>
          </fieldset>
        ))}

        <fieldset>
          <legend className="w-full border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">Contact</legend>
          <label className="mt-4 block max-w-sm">
            <span className="text-[15px] font-semibold">Phone number</span>
            <input
              value={values.phone ?? ''}
              onChange={(e) => setValues({ ...values, phone: e.target.value })}
              className="mt-1 w-full rounded border border-slate-500 px-3 py-2.5 outline-none focus:ring-4 focus:ring-gov-100"
              placeholder="(555) 555-0100"
            />
          </label>
        </fieldset>

        <fieldset>
          <legend className="w-full border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">Supporting documents</legend>
          <p className="mt-3 text-[15px] text-slate-700">
            Upload a document for each item below. Items verified by Slate don't need a document.
          </p>
          <ul className="mt-4 divide-y divide-slate-200 border border-slate-200">
            {program.scopes.map((s) => (
              <li key={s} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <p className="font-semibold">{DOC_LABELS[s]}</p>
                  <p className="text-sm text-slate-600">{DOC_EXAMPLES[s]}</p>
                </div>
                {meta[s] ? (
                  <span className="flex items-center gap-1.5 font-sans text-sm font-medium text-brand-700">
                    <Icon name="check" className="h-4 w-4" /> Verified electronically. No document needed
                  </span>
                ) : uploads[s] ? (
                  <span className="text-sm text-slate-700">
                    📄 {uploads[s]} <span className="text-amber-700">· pending manual review</span>
                  </span>
                ) : (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-gov-600 px-3 py-1.5 text-sm font-semibold text-gov-600 hover:bg-gov-50">
                    <Icon name="upload" className="h-4 w-4" /> Upload file
                    <input
                      type="file"
                      className="sr-only"
                      onChange={(e) => {
                        const name = e.target.files?.[0]?.name
                        if (name) setUploads({ ...uploads, [s]: name })
                      }}
                    />
                  </label>
                )}
              </li>
            ))}
          </ul>
        </fieldset>

        <div className="flex items-center gap-4 border-t border-slate-300 pt-6">
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-gov-600 px-6 py-3 font-semibold text-white hover:bg-gov-700 disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : 'Submit application'}
          </button>
          <p className="text-sm text-slate-600">
            {missingDocs.length === 0 ? 'Ready to submit.' : `${missingDocs.length} document(s) still needed.`}
          </p>
        </div>
      </form>

      {linkToken && <ConnectModal linkToken={linkToken} onSuccess={onSlateSuccess} onClose={() => setLinkToken(null)} />}
    </GovLayout>
  )
}
