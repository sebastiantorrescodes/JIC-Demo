import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, ApiError, fmtDateTime } from '../api.ts'
import type { AgencyData, Application } from '../api.ts'
import { SlateMark } from '../components/ui.tsx'
import GovLayout from './GovLayout.tsx'

export default function Confirmation() {
  const { appId } = useParams()
  const [app, setApp] = useState<Application | null>(null)
  const [error, setError] = useState('')
  const [check, setCheck] = useState<{ ok: boolean; text: string } | null>(null)
  const accessToken = appId ? sessionStorage.getItem(`gov_access_${appId}`) : null

  useEffect(() => {
    api<Application>(`/agency/applications/${appId}`)
      .then(setApp)
      .catch((e) => setError(e instanceof Error ? e.message : 'Not found'))
  }, [appId])

  async function recheck() {
    if (!accessToken) return
    try {
      const { data } = await api<{ data: AgencyData }>('/agency/data', { auth: accessToken })
      setCheck({ ok: true, text: `Access OK · received ${Object.keys(data).length} verified categories (${new Date().toLocaleTimeString()})` })
    } catch (e) {
      const denied = e instanceof ApiError && e.status === 403
      setCheck({ ok: false, text: denied ? 'Access denied: the applicant revoked this authorization in Slate.' : String(e) })
    }
  }

  if (error) return <GovLayout><p className="text-red-700">{error}</p></GovLayout>
  if (!app) return <GovLayout><p>Loading…</p></GovLayout>

  const initialSnap = app.summary?.filing_stage === 'initial'
  return (
    <GovLayout>
      <div className="border-l-8 border-green-700 bg-green-50 p-6">
        <h1 className="text-3xl font-bold text-green-900">{initialSnap ? 'Initial application filed' : 'Application submitted'}</h1>
        <p className="mt-2 text-lg">
          Your {app.agency.program} application was received on {fmtDateTime(app.submitted_at)}.
        </p>
        <p className="mt-4 text-sm uppercase tracking-wide text-slate-600">Confirmation number</p>
        <p className="font-mono text-2xl font-bold">{app.confirmation_number}</p>
        {app.summary?.form_id && (
          <p className="mt-3 text-sm text-green-900/90">
            {app.summary.form_id === 'LDSS-5166' ? 'Simplified SNAP application' : 'Standard SNAP application'} ({app.summary.form_id})
          </p>
        )}
        {app.agency.id === 'medicaid' && app.summary?.schema_version && (
          <p className="mt-3 text-sm text-green-900/90">
            {app.summary.msp_only
              ? 'Submitted under Medicare Savings Program (MSP) Only route.'
              : app.summary.nursing_home_included
                ? 'Includes Supplement A (Sections A–G, Nursing Home Coverage).'
                : app.summary.supplement_a_included
                  ? 'Includes Supplement A (Sections A–E).'
                  : 'Standard Medicaid application (DOH-4220).'}
          </p>
        )}
      </div>

      <h2 className="mt-8 text-xl font-bold text-gov-800">What happens next</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-slate-700">
        {app.method === 'slate' ? (
          <li>
            Your identity and records were verified electronically ({app.verified_scope_labels.join(', ')}), so a
            caseworker can begin review right away.
          </li>
        ) : !initialSnap && (
          <li>A caseworker will manually review the {app.uploaded_documents.length} document(s) you uploaded. This usually takes 2–4 weeks.</li>
        )}
        {initialSnap && <li>Complete and certify the remaining application during the follow-up process.</li>}
        <li>We may contact you for an interview.</li>
        <li>You'll receive a decision by mail and email.</li>
      </ol>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/gov" className="rounded bg-gov-600 px-5 py-2.5 font-semibold text-white hover:bg-gov-700">
          Apply for another program
        </Link>
        {app.method === 'slate' && (
          <Link
            to="/dashboard"
            className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 font-sans font-semibold text-white hover:bg-brand-700"
          >
            <SlateMark className="h-5 w-5" /> View in your Slate dashboard
          </Link>
        )}
      </div>

      {accessToken && (
        <section className="mt-12 rounded-lg border border-dashed border-slate-400 bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Caseworker view (demo)</p>
          <p className="mt-1 text-[15px] text-slate-700">
            Re-fetch the applicant's verified data with the agency's Slate access token. Try it again after revoking access
            in the Slate dashboard.
          </p>
          <button onClick={recheck} className="mt-3 rounded border border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50">
            Re-check verified data
          </button>
          {check && (
            <p className={`mt-3 text-sm font-medium ${check.ok ? 'text-green-800' : 'text-red-700'}`}>{check.text}</p>
          )}
        </section>
      )}
    </GovLayout>
  )
}
