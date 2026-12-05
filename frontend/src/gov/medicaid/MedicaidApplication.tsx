import { useCallback, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, SCOPE_LABELS } from '../../api.ts'
import type { AgencyData, Application as App, ScopeId } from '../../api.ts'
import { Icon, SlateMark, Spinner } from '../../components/ui.tsx'
import ConnectModal from '../../connect/ConnectModal.tsx'
import GovLayout from '../GovLayout.tsx'
import type { Program } from '../programs.ts'
import {
  applySlateDataToMedicaid,
  buildSubmissionPayload,
  computeCertifiedAnswersHash,
  computeRouteFlags,
  deriveEvidenceRequirements,
  getActiveSteps,
  syncDerivedCollections,
  validateStep,
} from './routing.ts'
import {
  DEMO_SCENARIOS,
  buildDemoScenario,
  createInitialMedicaidState,
} from './types.ts'
import type {
  DemoScenarioId,
  MedicaidFormState,
  SlateMeta,
  StepId,
  StepValidationError,
} from './types.ts'
import {
  StepAboutYou,
  StepHouseholdDetails,
  StepHouseholdRoster,
} from './steps/StepAboutAndHousehold.tsx'
import {
  StepIncome,
  StepWorkSchoolSupport,
} from './steps/StepIncomeAndWork.tsx'
import {
  StepAbsentParentSpouse,
  StepHealthInsurance,
  StepHealthPlan,
  StepHousingAndCare,
  StepMedicalBillsHealth,
} from './steps/StepInsuranceHousingHealth.tsx'
import {
  StepSuppApplicantSpouse,
  StepSuppAssetTransfers,
  StepSuppBankRetirement,
  StepSuppBurialTrustsVehicles,
  StepSuppCareServices,
  StepSuppHomeProperty,
  StepSuppInvestmentsInsurance,
  StepSuppTaxReturns,
} from './steps/StepSupplementA.tsx'
import {
  StepReview,
  StepSignAndSubmit,
  StepSupportingDocuments,
} from './steps/StepDocumentsReviewSign.tsx'
import { ErrorSummary, StepNavFooter, StepProgressHeader } from './uiPrimitives.tsx'

export default function MedicaidApplication({ program }: { program: Program }) {
  const navigate = useNavigate()
  const [state, setState] = useState<MedicaidFormState>(() =>
    syncDerivedCollections(createInitialMedicaidState()),
  )
  const [currentStepId, setCurrentStepId] = useState<StepId>('about_you')
  const [returnToReview, setReturnToReview] = useState(false)
  const [errors, setErrors] = useState<StepValidationError[]>([])
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [activeScenario, setActiveScenario] = useState<DemoScenarioId | null>(null)
  const [signatureInvalidated, setSignatureInvalidated] = useState(false)

  // Slate Connect state
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [openingSlate, setOpeningSlate] = useState(false)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [slateMeta, setSlateMeta] = useState<SlateMeta>({})
  const [demoPrefilled, setDemoPrefilled] = useState(false)

  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const errorSummaryRef = useRef<HTMLDivElement | null>(null)
  const submitGuardRef = useRef(false)
  const connectingSlateRef = useRef(false)

  const activeSteps = useMemo(() => getActiveSteps(state), [state])
  const routeFlags = useMemo(() => computeRouteFlags(state), [state])

  const currentIndex = useMemo(() => {
    const idx = activeSteps.findIndex((s) => s.id === currentStepId)
    return idx >= 0 ? idx : 0
  }, [activeSteps, currentStepId])

  const currentStep = activeSteps[currentIndex]

  const updateMedicaidState: React.Dispatch<React.SetStateAction<MedicaidFormState>> = useCallback(
    (action) => {
      setState((prev) => {
        const next = typeof action === 'function' ? action(prev) : action
        const nextDigest = computeCertifiedAnswersHash(next)
        const hasAnySignature =
          next.sectionJ.adultSignatures.some((s) => s.signatureName.trim().length > 0) ||
          next.sectionJ.suppApplicantSignature.trim().length > 0

        // If certifiable answers changed after signing, invalidate signatures immediately
        if (next.sectionJ.signedDigest && next.sectionJ.signedDigest !== nextDigest && hasAnySignature) {
          setSignatureInvalidated(true)
          return {
            ...next,
            sectionJ: {
              ...next.sectionJ,
              readTermsAndRights: false,
              adultSignatures: next.sectionJ.adultSignatures.map((s) => ({
                ...s,
                signatureName: '',
              })),
              suppCertificationAgreed: false,
              suppApplicantSignature: '',
              suppSpouseSignature: '',
              signedDigest: '',
            },
          }
        }

        // Capture digest when user signs for the first time
        if (!next.sectionJ.signedDigest && hasAnySignature) {
          setSignatureInvalidated(false)
          return {
            ...next,
            sectionJ: { ...next.sectionJ, signedDigest: nextDigest },
          }
        }

        return next
      })
    },
    [],
  )

  function focusHeading() {
    requestAnimationFrame(() => {
      const heading = headingRef.current
      heading?.focus({ preventScroll: true })
      heading?.parentElement?.scrollIntoView({ block: 'start' })
    })
  }

  function focusErrors() {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus()
      errorSummaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function goToStep(stepId: StepId, opts?: { fromReview?: boolean }) {
    setErrors([])
    setApiError('')
    setState((prev) => syncDerivedCollections(prev))
    setCurrentStepId(stepId)
    if (opts?.fromReview !== undefined) setReturnToReview(opts.fromReview)
    focusHeading()
  }

  function handleNext() {
    const synced = syncDerivedCollections(state)
    const stepErrors = validateStep(currentStep.id, synced, slateMeta)
    if (stepErrors.length > 0) {
      setErrors(stepErrors)
      focusErrors()
      return
    }
    setErrors([])
    setApiError('')
    setState(synced)
    const nextSteps = getActiveSteps(synced)
    const idx = nextSteps.findIndex((s) => s.id === currentStep.id)
    const next = nextSteps[idx + 1]
    if (next) {
      if (next.id === 'sign_and_submit') setSignatureInvalidated(false)
      setCurrentStepId(next.id)
      focusHeading()
    }
  }

  function handlePrevious() {
    // Previous always works even when the current step has validation errors
    setErrors([])
    setApiError('')
    const prev = activeSteps[currentIndex - 1]
    if (prev) {
      setCurrentStepId(prev.id)
      focusHeading()
    }
  }

  function handleReturnToReview() {
    const synced = syncDerivedCollections(state)
    const stepErrors = validateStep(currentStep.id, synced, slateMeta)
    if (stepErrors.length > 0) {
      setErrors(stepErrors)
      focusErrors()
      return
    }
    setErrors([])
    setState(synced)
    setReturnToReview(false)
    setCurrentStepId('review')
    focusHeading()
  }

  async function openSlate() {
    setApiError('')
    setOpeningSlate(true)
    try {
      const r = await api<{ link_token: string }>('/agency/link-token', {
        body: { agency_id: program.id },
      })
      setLinkToken(r.link_token)
    } catch (e) {
      setApiError(e instanceof Error ? e.message : 'Could not start Slate')
    } finally {
      setOpeningSlate(false)
    }
  }

  async function onSlateSuccess(publicToken: string) {
    if (connectingSlateRef.current) return
    connectingSlateRef.current = true
    try {
      const { access_token } = await api<{ access_token: string }>('/agency/exchange', {
        body: { public_token: publicToken },
      })
      const { data, medicaid_demo_profile } = await api<{
        data: AgencyData
        medicaid_demo_profile?: 'standard_family'
      }>('/agency/data', { auth: access_token })
      const profile = !activeScenario && !demoPrefilled ? medicaid_demo_profile : undefined
      const { nextState, nextMeta } = applySlateDataToMedicaid(state, slateMeta, data, profile)
      setAccessToken(access_token)
      setSlateMeta(nextMeta)
      updateMedicaidState(nextState)
      if (profile) setDemoPrefilled(true)
      setErrors([])
      setApiError('')
      if (medicaid_demo_profile && getActiveSteps(nextState).every(({ id }) =>
        id === 'sign_and_submit' || validateStep(id, nextState, nextMeta).length === 0,
      )) {
        goToStep('review', { fromReview: false })
      }
    } catch (e) {
      setApiError(e instanceof Error ? e.message : 'Could not retrieve verified data')
    } finally {
      connectingSlateRef.current = false
      setLinkToken(null)
    }
  }

  function loadScenario(id: DemoScenarioId) {
    const demo = syncDerivedCollections(buildDemoScenario(id))
    setState(demo)
    setActiveScenario(id)
    setSlateMeta({})
    setAccessToken(null)
    setDemoPrefilled(false)
    setErrors([])
    setApiError('')
    setSignatureInvalidated(false)
    setReturnToReview(false)
    setCurrentStepId('about_you')
    focusHeading()
  }

  function resetBlank() {
    setState(syncDerivedCollections(createInitialMedicaidState()))
    setActiveScenario(null)
    setSlateMeta({})
    setAccessToken(null)
    setDemoPrefilled(false)
    setErrors([])
    setApiError('')
    setSignatureInvalidated(false)
    setReturnToReview(false)
    setCurrentStepId('about_you')
    focusHeading()
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (currentStep.id !== 'sign_and_submit') {
      handleNext()
      return
    }
    if (submitGuardRef.current || submitting) return

    const synced = syncDerivedCollections(state)
    const stepErrors = validateStep('sign_and_submit', synced, slateMeta)
    if (stepErrors.length > 0) {
      setErrors(stepErrors)
      focusErrors()
      return
    }

    // Re-check all active steps to guarantee inactive edits didn't leave gaps
    const stepsNow = getActiveSteps(synced)
    for (const s of stepsNow) {
      if (s.id === 'sign_and_submit' || s.id === 'review') continue
      const errs = validateStep(s.id, synced, slateMeta)
      if (errs.length > 0) {
        setCurrentStepId(s.id)
        setErrors(errs)
        focusErrors()
        return
      }
    }

    submitGuardRef.current = true
    setSubmitting(true)
    setApiError('')
    setErrors([])

    try {
      const payload = buildSubmissionPayload(synced, slateMeta)
      const evidence = deriveEvidenceRequirements(synced, slateMeta)
      const uploadedFiles = evidence
        .filter((item) => item.status === 'uploaded' && item.uploadedFileName)
        .map((item) => item.uploadedFileName as string)

      const app = await api<App>('/agency/applications', {
        auth: accessToken ?? undefined,
        body: {
          agency_id: program.id,
          form: payload,
          uploaded_documents: uploadedFiles,
        },
      })
      if (accessToken) sessionStorage.setItem(`gov_access_${app.id}`, accessToken)
      navigate(`/gov/confirmation/${app.id}`)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Submission failed. Please try again.')
      setSubmitting(false)
      submitGuardRef.current = false
    }
  }

  const verifiedScopes = Object.keys(slateMeta) as ScopeId[]
  const routeBadge = routeFlags.mspOnly
    ? 'MSP-only route'
    : routeFlags.needsNursingHomeSections
      ? 'Includes Supplement A (A–G · Nursing Home)'
      : routeFlags.needsSupplementA
        ? 'Includes Supplement A (A–E)'
        : 'Standard DOH-4220 route'

  return (
    <GovLayout>
      <nav aria-label="Breadcrumb" className="text-sm text-gov-600">
        <Link to="/gov" className="underline">
          Programs
        </Link>{' '}
        <span className="text-slate-400">/</span> {program.name}
      </nav>
      <h1 className="mt-3 text-3xl font-bold text-gov-800">{program.name} application</h1>
      <p className="mt-1 text-slate-700">{program.agency}</p>

      {/* Slate Connect Banner */}
      {verifiedScopes.length === 0 ? (
        <section className="mt-6 flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-lg font-bold text-gov-800">Skip the paperwork</p>
            <p className="text-[15px] text-slate-700">
              Verify your identity, address, household, and income instantly with Slate. Verified fields are pre-filled and locked, while preserving any answers you enter manually.
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Sharing all categories with the demo account also fills in editable fictional answers and selects sample documents for review.
            </p>
          </div>
          <button
            type="button"
            onClick={openSlate}
            disabled={openingSlate}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-brand-600 px-5 py-3 font-sans text-[15px] font-semibold text-white shadow hover:bg-brand-700"
          >
            {openingSlate ? <Spinner /> : <SlateMark className="h-6 w-6" />}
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
              {verifiedScopes.length} of {program.scopes.length} requested categories verified at the source:{' '}
              {verifiedScopes.map((s) => SCOPE_LABELS[s]).join(', ')}. Verified fields are locked and manual answers are preserved.
            </p>
            {demoPrefilled && (
              <p className="mt-1 text-sm text-brand-900/80">
                Editable fictional answers and sample documents were added for this demo. Review them before signing.
              </p>
            )}
          </div>
          <button type="button" onClick={openSlate} className="text-sm font-semibold text-brand-700 underline">
            Reconnect
          </button>
        </section>
      )}

      {/* Fictional Demo Scenarios Quick-Fill Panel */}
      <details className="mt-4 rounded-lg border border-dashed border-slate-400 bg-slate-50 px-4 py-3 text-sm">
        <summary className="cursor-pointer select-none font-semibold text-slate-700">
          Demo scenarios (fictional prefill presets — standard, Supplement A, nursing home, MSP-only)
        </summary>
        <p className="mt-2 text-xs text-slate-600">
          Load a fictional State of Columbia applicant profile to walk through each conditional Medicaid route step by step.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => loadScenario(sc.id)}
              className={`rounded border p-3 text-left transition ${
                activeScenario === sc.id
                  ? 'border-gov-600 bg-gov-50 ring-2 ring-gov-600/20'
                  : 'border-slate-300 bg-white hover:bg-gov-50/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-semibold text-gov-800">{sc.label}</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {sc.badge}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{sc.description}</p>
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={resetBlank}
            className="text-xs font-semibold text-slate-600 underline hover:text-slate-900"
          >
            Clear form and start blank
          </button>
        </div>
      </details>

      {/* Progress bar & current step heading */}
      <StepProgressHeader
        currentIndex={currentIndex}
        steps={activeSteps}
        routeBadge={routeBadge}
        headingRef={headingRef}
      />

      {/* API Error */}
      {apiError && (
        <div className="mt-6 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-red-800" role="alert">
          {apiError}
        </div>
      )}

      {/* Validation Error Summary */}
      <ErrorSummary errors={errors} summaryRef={errorSummaryRef} />

      {/* Current Step Form */}
      <form onSubmit={handleSubmit} noValidate className="mt-6">
        {currentStep.id === 'about_you' && (
          <StepAboutYou state={state} setState={updateMedicaidState} slateMeta={slateMeta} errors={errors} />
        )}
        {currentStep.id === 'household_roster' && (
          <StepHouseholdRoster state={state} setState={updateMedicaidState} slateMeta={slateMeta} errors={errors} />
        )}
        {currentStep.id === 'household_details' && (
          <StepHouseholdDetails state={state} setState={updateMedicaidState} slateMeta={slateMeta} errors={errors} />
        )}
        {currentStep.id === 'income' && (
          <StepIncome state={state} setState={updateMedicaidState} slateMeta={slateMeta} errors={errors} />
        )}
        {currentStep.id === 'work_school_support' && (
          <StepWorkSchoolSupport state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'health_insurance' && (
          <StepHealthInsurance state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'housing_and_care' && (
          <StepHousingAndCare state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'medical_bills_health' && (
          <StepMedicalBillsHealth state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'absent_parent_spouse' && (
          <StepAbsentParentSpouse state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'health_plan' && (
          <StepHealthPlan state={state} setState={updateMedicaidState} />
        )}
        {currentStep.id === 'supp_applicant_spouse' && (
          <StepSuppApplicantSpouse state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_care_services' && (
          <StepSuppCareServices state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_bank_retirement' && (
          <StepSuppBankRetirement state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_investments_insurance' && (
          <StepSuppInvestmentsInsurance state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_burial_trusts_vehicles' && (
          <StepSuppBurialTrustsVehicles state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_home_property' && (
          <StepSuppHomeProperty state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_asset_transfers' && (
          <StepSuppAssetTransfers state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supp_tax_returns' && (
          <StepSuppTaxReturns state={state} setState={updateMedicaidState} errors={errors} />
        )}
        {currentStep.id === 'supporting_documents' && (
          <StepSupportingDocuments
            state={state}
            setState={updateMedicaidState}
            slateMeta={slateMeta}
            errors={errors}
            onOpenSlate={openSlate}
          />
        )}
        {currentStep.id === 'review' && (
          <StepReview
            state={state}
            slateMeta={slateMeta}
            onEditStep={(stepId) => goToStep(stepId, { fromReview: true })}
          />
        )}
        {currentStep.id === 'sign_and_submit' && (
          <StepSignAndSubmit
            state={state}
            setState={updateMedicaidState}
            errors={errors}
            signatureInvalidated={signatureInvalidated}
          />
        )}

        <StepNavFooter
          canGoPrevious={currentIndex > 0}
          isLastStep={currentStep.id === 'sign_and_submit'}
          submitting={submitting}
          returnToReviewAvailable={returnToReview && currentStep.id !== 'review'}
          onPrevious={handlePrevious}
          onNext={handleNext}
          onReturnToReview={handleReturnToReview}
        />
      </form>

      {linkToken && (
        <ConnectModal
          linkToken={linkToken}
          onSuccess={onSlateSuccess}
          onClose={() => {
            if (!connectingSlateRef.current) setLinkToken(null)
          }}
        />
      )}
    </GovLayout>
  )
}
