import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, session } from '../api.ts'
import { Icon, SlateLogo } from '../components/ui.tsx'

export default function Landing() {
  const [storage, setStorage] = useState<string | null>(null)
  const [resetMsg, setResetMsg] = useState('')

  useEffect(() => {
    api<{ storage: string }>('/demo/info')
      .then((r) => setStorage(r.storage))
      .catch(() => setStorage('offline'))
  }, [])

  async function reset() {
    await api('/demo/reset', { method: 'POST' })
    session.clear()
    sessionStorage.clear()
    setResetMsg('Demo data reset')
    setTimeout(() => setResetMsg(''), 2500)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 to-white font-sans">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <SlateLogo />
        <h1 className="mt-16 max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight">
          Verify once.
          <br />
          <span className="text-brand-600">Apply everywhere.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-slate-600">
          Slate is consent-based verification infrastructure for government services. Citizens share verified records
          from trusted sources, so they don't have to upload the same documents again and again.
        </p>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <DemoCard
            to="/gov"
            step="1"
            title="Government benefits portal"
            body="A simulated state agency site that integrates “Connect with Slate”."
            icon="building"
          />
          <DemoCard
            to="/gov/apply/snap"
            step="2"
            title="Slate Connect"
            body="The consent flow. Start a SNAP application and click Connect with Slate."
            icon="shield"
          />
          <DemoCard
            to="/dashboard"
            step="3"
            title="Citizen dashboard"
            body="Verified info, applications, permissions, and full access history."
            icon="grid"
          />
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 text-sm text-slate-500">
          <span>
            API:{' '}
            <span className={storage === 'offline' ? 'text-red-600' : 'text-slate-700'}>
              {storage === null ? 'checking…' : storage === 'offline' ? 'backend not running' : `connected (${storage} storage)`}
            </span>
          </span>
          <a href="http://127.0.0.1:8000/docs" target="_blank" rel="noreferrer" className="underline hover:text-ink">
            API docs
          </a>
          <button onClick={reset} className="underline hover:text-ink">
            Reset demo data
          </button>
          {resetMsg && <span className="text-brand-700">{resetMsg}</span>}
        </div>
        <p className="mt-6 text-xs text-slate-400">All people, agencies, and records in this demo are fictional.</p>
      </div>
    </div>
  )
}

function DemoCard({ to, step, title, body, icon }: { to: string; step: string; title: string; body: string; icon: string }) {
  return (
    <Link to={to} className="group rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-300">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Icon name={icon} />
        </span>
        <span className="text-xs font-semibold text-slate-400">STEP {step}</span>
      </div>
      <h2 className="mt-4 font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{body}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-700">
        Open <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
