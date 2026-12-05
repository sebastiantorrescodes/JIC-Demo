import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, SCOPE_LABELS } from '../../api.ts'
import type { AgencyData, Application, ScopeId } from '../../api.ts'
import { Icon, SlateMark, Spinner } from '../../components/ui.tsx'
import ConnectModal from '../../connect/ConnectModal.tsx'
import GovLayout from '../GovLayout.tsx'
import type { Program } from '../programs.ts'
import { ErrorSummary, SectionCallout, StepNavFooter, StepProgressHeader } from '../medicaid/uiPrimitives.tsx'
import type { StepValidationError } from '../medicaid/types.ts'
import {
  buildSubmission, createDraft, documentName, getEvidence, getSectionGroups, getSteps, getView, isInitial, validateStep,
} from './model.ts'
import type { QuestionGroup, SnapDraft } from './model.ts'
import { CERTIFICATION, FORMS, INCOME_TYPES } from './questions.ts'
import type { StepId } from './questions.ts'
import { OptionalVoterRegistration, RouteSelection, secondaryButton, SnapDocuments, SnapField, SnapReview, SourceNotes } from './SnapFields.tsx'

const repeatable = {
  household: { type: 'person', label: 'Add household member' },
  income: { type: 'income', label: 'Add income' },
  resources: { type: 'vehicle', label: 'Add vehicle' },
  other: { type: 'additional', label: 'Add additional information' },
} as const

export default function SnapApplication({ program }: { program: Program }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(createDraft)
  const [stepId, setStepId] = useState<StepId>('about')
  const [fromReview, setFromReview] = useState(false)
  const [errors, setErrors] = useState<StepValidationError[]>([])
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [linkToken, setLinkToken] = useState<string>()
  const [openingSlate, setOpeningSlate] = useState(false)
  const [connection, setConnection] = useState<{ data: AgencyData; demo: boolean; token: string }>()
  const [signatureInvalidated, setSignatureInvalidated] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const errorSummary = useRef<HTMLDivElement>(null)
  const apiAlert = useRef<HTMLParagraphElement>(null)
  const connectButton = useRef<HTMLButtonElement>(null)
  const connectGuard = useRef(false)
  const submitGuard = useRef(false)
  const pendingRequest = useRef<{ fingerprint: string; id: string } | undefined>(undefined)

  const view = getView(draft, connection?.data, connection?.demo)
  const steps = getSteps(draft)
  const index = Math.max(0, steps.findIndex((step) => step.id === stepId))
  const current = steps[index].id
  const form = FORMS[draft.route]
  const signing = current === 'sign'
  const initial = isInitial(draft)
  const records = Object.keys(view.data) as ScopeId[]
  const groups = getSectionGroups(current, draft, view)
  const addable = current in repeatable ? repeatable[current as keyof typeof repeatable] : undefined

  function focus(ref: React.RefObject<HTMLElement | null>) {
    requestAnimationFrame(() => {
      ref.current?.focus({ preventScroll: true })
      const container = ref.current === heading.current ? ref.current?.parentElement : ref.current
      ;(container ?? ref.current)?.scrollIntoView({ block: 'start' })
    })
  }

  function go(next: StepId, edit = false) {
    setErrors([])
    setApiError('')
    setStepId(next)
    setFromReview(edit && next !== 'review' && next !== 'sign')
    focus(heading)
  }

  function changeDraft(transform: (prev: SnapDraft) => SnapDraft) {
    setDraft((prev) => {
      if (Object.values(prev.signatures).some((v) => v.trim().length > 0)) {
        setSignatureInvalidated(true)
      }
      return { ...transform(prev), signatures: {} }
    })
  }

  function setAnswer(key: string, value: string) {
    if (signing) {
      setSignatureInvalidated(false)
      setDraft((prev) => ({ ...prev, signatures: { ...prev.signatures, [key]: value } }))
    } else {
      changeDraft((prev) => ({ ...prev, answers: { ...prev.answers, [key]: value } }))
    }
    setErrors((prev) => prev.filter((error) => error.fieldId !== key))
  }

  function setRoute(route: SnapDraft['route']) {
    if (route === draft.route) return
    changeDraft((prev) => ({
      ...prev,
      route,
      answers: Object.fromEntries(Object.entries(prev.answers).map(([key, value]) => {
        if (key.endsWith('.sex')) {
          const aliases: Record<string, string> = route === 'standard' ? { Male: 'M', Female: 'F' } : { M: 'Male', F: 'Female' }
          return [key, aliases[value] ?? value]
        }
        if (route === 'simplified' && /^income\..+\.source$/.test(key) && value && !INCOME_TYPES.includes(value)) {
          return [key, 'Other']
        }
        return [key, value]
      })),
    }))
    go('about', fromReview)
  }

  function addRow() {
    if (!addable) return
    const id = crypto.randomUUID()
    changeDraft((prev) => ({ ...prev, rows: { ...prev.rows, [addable.type]: [...prev.rows[addable.type], id] } }))
    requestAnimationFrame(() => document.getElementById(`row-${id}`)?.focus())
  }

  function canRemove(group: QuestionGroup) {
    return group.rowId && group.rowType && group.rowId !== 'self' &&
      (draft.rows[group.rowType] as string[]).includes(group.rowId) &&
      !group.fields.some(({ key }) => view.verified[key])
  }

  function removeRow(group: QuestionGroup) {
    const { rowId, rowType } = group
    if (!rowId || !rowType || !canRemove(group)) return
    const prefix = `${rowType}.${rowId}.`
    changeDraft((prev) => ({
      ...prev,
      rows: { ...prev.rows, [rowType]: prev.rows[rowType].filter((id) => id !== rowId) },
      answers: Object.fromEntries(Object.entries(prev.answers).filter(([key]) => !key.startsWith(prefix))),
    }))
    setErrors((prev) => prev.filter(({ fieldId }) => !fieldId.startsWith(prefix)))
    requestAnimationFrame(() => document.getElementById('snap-add-row')?.focus())
  }

  function validate(id: StepId) {
    const issues = validateStep(id, draft, view)
    setErrors(issues)
    if (issues.length) focus(errorSummary)
    return !issues.length
  }

  function next() {
    if (!validate(current)) return
    const destination = steps[index + 1]?.id
    if (destination) go(destination, fromReview)
  }

  function returnToReview() {
    if (!validate(current)) return
    go('review')
  }

  async function openSlate() {
    if (connectGuard.current || submitting) return
    connectGuard.current = true
    setOpeningSlate(true)
    setApiError('')
    try {
      const result = await api<{ link_token: string }>('/agency/link-token', { body: { agency_id: program.id } })
      setLinkToken(result.link_token)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not start Slate')
      focus(apiAlert)
    } finally {
      setOpeningSlate(false)
      connectGuard.current = false
    }
  }

  function closeSlate() {
    if (connectGuard.current) return
    setLinkToken(undefined)
    requestAnimationFrame(() => connectButton.current?.focus())
  }

  async function applySlate(publicToken: string) {
    if (connectGuard.current) return
    connectGuard.current = true
    setApiError('')
    try {
      const { access_token } = await api<{ access_token: string }>('/agency/exchange', { body: { public_token: publicToken } })
      const result = await api<{ data: AgencyData; snap_demo_profile?: string }>('/agency/data', { auth: access_token })
      const demo = result.snap_demo_profile === 'alvarez_family'
      setConnection({ data: result.data, demo, token: access_token })
      changeDraft((prev) => prev)
      setErrors([])
      if (demo) {
        const filled = getView(draft, result.data, demo)
        const ready = steps.every(({ id }) => id === 'sign' || validateStep(id, draft, filled).length === 0)
        if (ready) {
          setLinkToken(undefined)
          go('review')
          return
        }
      }
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not retrieve verified data')
      focus(apiAlert)
    } finally {
      connectGuard.current = false
    }
    closeSlate()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!signing) {
      next()
      return
    }
    if (submitGuard.current || submitting) return
    const invalid = steps.find(({ id }) => validateStep(id, draft, view).length)
    if (invalid) {
      if (invalid.id !== current) go(invalid.id)
      validate(invalid.id)
      return
    }

    submitGuard.current = true
    setSubmitting(true)
    setApiError('')
    const payload = buildSubmission(draft, view)
    const files = getEvidence(draft, view).filter((item) => !item.verified)
      .map((item) => documentName(draft, view, item)).filter(Boolean)
    const fingerprint = JSON.stringify([payload, files, connection?.token])
    if (pendingRequest.current?.fingerprint !== fingerprint) {
      pendingRequest.current = { fingerprint, id: crypto.randomUUID() }
    }
    try {
      const app = await api<Application>('/agency/applications', {
        auth: connection?.token,
        body: { agency_id: program.id, form: payload, uploaded_documents: files, request_id: pendingRequest.current.id },
      })
      if (connection) sessionStorage.setItem(`gov_access_${app.id}`, connection.token)
      navigate(`/gov/confirmation/${app.id}`)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Submission failed')
      focus(apiAlert)
    } finally {
      submitGuard.current = false
      setSubmitting(false)
    }
  }

  return (
    <GovLayout>
      <nav aria-label="Breadcrumb" className="text-sm text-gov-600">
        <Link to="/gov" className="underline">Programs</Link> <span aria-hidden="true">/</span> SNAP
      </nav>
      <h1 className="mt-3 text-3xl font-bold text-gov-800">{program.name} application</h1>
      <p className="mt-1 text-slate-700">{program.agency} · State of Columbia demo based on New York SNAP forms (LDSS-4826 &amp; LDSS-5166)</p>

      {records.length === 0 ? (
        <section aria-label="Slate Connect" className="mt-6 flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold text-gov-800">Skip the paperwork</p>
            <p className="text-[15px] text-slate-700">
              Verify your identity, address, household, employment, and income instantly with Slate. Verified fields are pre-filled and locked, while preserving any answers you enter manually.
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Sharing all categories with the demo account also fills in editable fictional answers and selects sample documents so you can review the application before signing.
            </p>
          </div>
          <button ref={connectButton} type="button" onClick={openSlate} disabled={openingSlate || submitting}
            className="flex shrink-0 items-center justify-center gap-2.5 rounded-xl bg-brand-600 px-5 py-3 font-sans text-[15px] font-semibold text-white shadow hover:bg-brand-700 disabled:opacity-60">
            {openingSlate ? <Spinner /> : <SlateMark className="h-6 w-6" />}
            Connect with Slate
          </button>
        </section>
      ) : (
        <section aria-label="Slate Connect" className="mt-6 flex flex-wrap items-start gap-3 rounded-lg border border-brand-200 bg-brand-50 p-5">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-brand-600 text-white">
            <Icon name="check" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-brand-900">Verified information received from Slate</p>
            <p className="text-[15px] text-brand-900/80">
              {records.length} of {program.scopes.length} requested categories verified at the source:{' '}
              {records.map((scope) => SCOPE_LABELS[scope]).join(', ')}. Verified fields are locked and manual answers are preserved.
            </p>
            {view.demo && (
              <p className="mt-1 text-sm text-brand-900/80">
                Editable fictional answers and sample document names were added across all sections for this demo. Signatures remain blank for you to complete.
              </p>
            )}
          </div>
          <button ref={connectButton} type="button" onClick={openSlate} disabled={openingSlate || submitting}
            className="text-sm font-semibold text-brand-700 underline disabled:opacity-60">
            Reconnect
          </button>
        </section>
      )}

      <StepProgressHeader applicationLabel="SNAP application" currentIndex={index} steps={steps} routeBadge={form.id} headingRef={heading} />
      <ErrorSummary errors={errors} summaryRef={errorSummary} />
      {apiError && <p ref={apiAlert} tabIndex={-1} role="alert" className="mt-4 border-l-4 border-red-700 bg-red-50 p-4 text-red-900">{apiError}</p>}

      <form className="mt-5" noValidate onSubmit={submit}>
        <fieldset disabled={submitting} className="min-w-0 space-y-5">
          {current === 'about' && <RouteSelection draft={draft} view={view} onChange={setRoute} />}
          {current === 'review' ? <SnapReview draft={draft} view={view} onEdit={(id) => go(id, true)} />
            : current === 'documents' ? <SnapDocuments draft={draft} view={view}
                onFile={(key, value) => changeDraft((prev) => ({ ...prev, documents: { ...prev.documents, [key]: value } }))} />
              : <>
                {(!initial || !signing) && <SourceNotes step={current} route={draft.route} />}
                {signing && signatureInvalidated && (
                  <SectionCallout tone="warning" title="Signature cleared after edits">
                    Your application answers changed after you started signing, so certification and signature fields were cleared. Please review and sign below.
                  </SectionCallout>
                )}
                {signing && <p className="rounded-lg border border-slate-300 bg-white p-4 leading-relaxed">
                  {initial ? 'Sign to establish the filing date for this demo application.' : CERTIFICATION[draft.route]}
                </p>}
                {current === 'income' && typeof view.data.employment?.employer === 'string' && (
                  <p className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm">Slate employment record · {view.data.employment.employer}</p>
                )}
                {current === 'resources' && <p className="font-semibold">How many cars, trucks or other vehicles do you or anyone in your household have? <span className="font-normal">({view.rows.vehicle.length})</span></p>}
                {current === 'other' && <p className="text-sm text-slate-700">Use this area for additional information:</p>}
                {current === 'education' && !groups.length && <p className="text-slate-700">This section applies to household members age 16 or older.</p>}
                {current === 'income' && !view.rows.income.length && <p className="text-sm text-slate-700">Add each income source, or continue if no one receives income.</p>}
                {groups.map((group, groupIndex) => (
                  <section key={group.rowId ?? groupIndex} className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
                    {group.title && <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                      <h3 id={group.rowId ? `row-${group.rowId}` : undefined} tabIndex={group.rowId ? -1 : undefined}
                        className="min-w-0 break-words text-lg font-bold text-gov-800">{group.title}</h3>
                      {canRemove(group) && <button type="button" aria-label={`Remove ${group.title}`} className={secondaryButton} onClick={() => removeRow(group)}>Remove</button>}
                    </div>}
                    <div className="grid min-w-0 grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
                      {group.fields.map((question) => {
                        const scope = view.verified[question.key]
                        const value = (signing ? draft.signatures : view.answers)[question.key] ?? ''
                        const wide = question.type === 'yesno' || question.type === 'checks' || question.type === 'memo' || question.type === 'check'
                        return <div key={question.key} className={wide ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
                          <SnapField question={question} value={value} onChange={(answer) => setAnswer(question.key, answer)}
                            demo={view.demoFields.has(question.key)} errors={errors}
                            verified={scope ? String(view.data[scope]?._verified_by ?? 'the issuing source') : undefined}
                            last4={question.key === 'person.self.ssn' ? view.last4 : undefined} />
                        </div>
                      })}
                    </div>
                  </section>
                ))}
                {addable && <button id="snap-add-row" type="button" className={secondaryButton} onClick={addRow}>{addable.label}</button>}
                {current === 'representative' && draft.route === 'standard' && <OptionalVoterRegistration />}
              </>}
        </fieldset>
        <StepNavFooter canGoPrevious={index > 0} isLastStep={signing} submitting={submitting}
          returnToReviewAvailable={fromReview && !signing} onPrevious={() => go(steps[index - 1].id, fromReview)}
          onNext={next} onReturnToReview={returnToReview} submitLabel={initial ? 'File initial application' : 'Submit application'} />
      </form>
      {linkToken && <ConnectModal linkToken={linkToken} onSuccess={applySlate} onClose={closeSlate} />}
    </GovLayout>
  )
}
