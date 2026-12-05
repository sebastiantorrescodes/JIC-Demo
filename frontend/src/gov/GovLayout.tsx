import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { DemoRibbon } from '../components/ui.tsx'

/** Generic state-agency look for the simulated portal ("State of Columbia" is fictional). */
export default function GovLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white font-gov text-[17px] text-slate-900">
      <DemoRibbon />
      <div className="bg-slate-100 px-4 py-1.5 text-xs text-slate-700">
        <div className="mx-auto max-w-5xl">Simulated website of the State of Columbia (fictional)</div>
      </div>
      <header className="bg-gov-800 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/gov" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-gov-gold text-sm font-bold text-gov-gold">
              CO
            </span>
            <span>
              <span className="block text-xs uppercase tracking-widest text-slate-300">State of Columbia</span>
              <span className="block text-xl font-bold leading-tight">Benefits Portal</span>
            </span>
          </Link>
          <nav className="hidden gap-6 text-sm sm:flex">
            <Link to="/gov" className="hover:underline">Programs</Link>
            <span className="cursor-default opacity-70">Check status</span>
            <span className="cursor-default opacity-70">Help</span>
          </nav>
        </div>
        <div className="h-1 bg-gov-gold" />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      <footer className="bg-gov-800 py-6 text-sm text-slate-300">
        <div className="mx-auto max-w-5xl px-4">
          State of Columbia · Department of Human Services · Benefits Portal (simulated for the Slate demo)
        </div>
      </footer>
    </div>
  )
}
