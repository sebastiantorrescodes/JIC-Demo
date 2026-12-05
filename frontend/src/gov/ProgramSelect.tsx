import { Link } from 'react-router'
import { SCOPE_LABELS } from '../api.ts'
import GovLayout from './GovLayout.tsx'
import { PROGRAMS } from './programs.ts'

export default function ProgramSelect() {
  return (
    <GovLayout>
      <h1 className="text-3xl font-bold text-gov-800">Apply for benefits</h1>
      <p className="mt-2 max-w-2xl text-slate-700">
        Choose a program to start your application. You'll need documents that prove your identity, residency,
        and income, or you can verify them instantly with Slate.
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {PROGRAMS.map((p) => (
          <div key={p.id} className="flex flex-col border-t-4 border-gov-600 bg-gov-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gov-700">{p.agency}</p>
            <h2 className="mt-2 text-xl font-bold text-gov-800">{p.name}</h2>
            <p className="mt-2 text-[15px] text-slate-700">{p.blurb}</p>
            <dl className="mt-4 space-y-1 text-sm text-slate-600">
              <div>
                <dt className="inline font-semibold">Processing time: </dt>
                <dd className="inline">{p.processing}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">You'll need: </dt>
                <dd className="inline">{p.scopes.map((s) => SCOPE_LABELS[s].toLowerCase()).join(', ')}</dd>
              </div>
            </dl>
            <Link
              to={`/gov/apply/${p.id}`}
              className="mt-5 inline-block self-start rounded bg-gov-600 px-5 py-2.5 font-semibold text-white hover:bg-gov-700"
            >
              Start application
            </Link>
          </div>
        ))}
      </div>
    </GovLayout>
  )
}
