import { Icon, SlateMark } from '../../../components/ui.tsx'
import {
  computeRouteFlags,
  deriveEvidenceRequirements,
  getActiveSteps,
  getApplyingMembers,
} from '../routing.ts'
import type {
  MedicaidFormState,
  SlateMeta,
  StepId,
  StepValidationError,
} from '../types.ts'
import { CheckboxField, FieldError, SectionCallout, TextField } from '../uiPrimitives.tsx'

type SetState = React.Dispatch<React.SetStateAction<MedicaidFormState>>

/* ---------- Supporting Documents Step ---------- */

export function StepSupportingDocuments({
  state,
  setState,
  slateMeta,
  errors,
  onOpenSlate,
}: {
  state: MedicaidFormState
  setState: SetState
  slateMeta: SlateMeta
  errors: StepValidationError[]
  onOpenSlate: () => void
}) {
  const requirements = deriveEvidenceRequirements(state, slateMeta)
  const verifiedCount = requirements.filter((r) => r.status === 'verified').length
  const uploadedCount = requirements.filter((r) => r.status === 'uploaded').length
  const neededCount = requirements.filter((r) => r.status === 'needed').length

  const setDocFile = (id: string, fileName: string | null) =>
    setState((prev) => {
      const next = { ...prev.documentUploads }
      if (fileName) next[id] = fileName
      else delete next[id]
      return { ...prev, documentUploads: next }
    })

  const attachDemoFilesForMissing = () =>
    setState((prev) => {
      const next = { ...prev.documentUploads }
      for (const req of requirements) {
        if (req.status === 'needed') {
          next[req.id] = `demo-${req.id.replace(/[^a-z0-9]+/gi, '-')}.pdf`
        }
      }
      return { ...prev, documentUploads: next }
    })

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="Documents Needed When You Apply for Health Insurance">
        <p>
          YOU DO NOT NEED TO SHOW US ALL OF THESE DOCUMENTS. We only need documents that apply to you or others who are applying based on your answers. Items verified electronically through Slate do not require a separate upload.
        </p>
        <p className="text-sm text-slate-600">
          Demo mode notice: selecting a file records its filename only so you can complete the simulated review and submission flow. No real document contents are transmitted or stored.
        </p>
      </SectionCallout>

      {/* Summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
        <div className="flex flex-wrap gap-4">
          <span className="font-semibold text-brand-700">{verifiedCount} verified via Slate</span>
          <span className="font-semibold text-gov-800">{uploadedCount} demo file(s) selected</span>
          <span className={`font-semibold ${neededCount > 0 ? 'text-amber-800' : 'text-green-800'}`}>
            {neededCount} still needed
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenSlate}
            className="inline-flex items-center gap-1.5 rounded border border-brand-600 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50"
          >
            <SlateMark className="h-3.5 w-3.5" />
            {Object.keys(slateMeta).length > 0 ? 'Reconnect Slate' : 'Verify with Slate'}
          </button>
          {neededCount > 0 && (
            <button
              type="button"
              onClick={attachDemoFilesForMissing}
              className="rounded border border-slate-400 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Use sample demo filenames ({neededCount})
            </button>
          )}
        </div>
      </div>

      {requirements.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-5 text-slate-700">
          No additional supporting documents are required based on your current answers.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-300 bg-white">
          {requirements.map((req) => (
            <li
              key={req.id}
              id={`doc-${req.id}`}
              tabIndex={-1}
              className="flex flex-col gap-3 p-4 outline-none sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900">{req.title}</p>
                  <span className="text-xs text-slate-500">{req.sourceRef}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{req.triggeredBy}</p>
                <ul className="mt-1.5 list-disc pl-5 text-xs text-slate-600">
                  {req.examples.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
                {req.slateNote && (
                  <p className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                    {req.slateNote}
                  </p>
                )}
                <FieldError fieldId={`doc-${req.id}`} errors={errors} />
              </div>

              <div className="flex flex-none flex-col items-start gap-2 sm:items-end">
                {req.status === 'verified' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 font-sans text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
                    <Icon name="check" className="h-3.5 w-3.5" />
                    Verified electronically · {req.verifiedBy}
                  </span>
                ) : req.status === 'uploaded' ? (
                  <div className="flex flex-col items-start gap-1 sm:items-end">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gov-50 px-3 py-1 text-xs font-semibold text-gov-800 ring-1 ring-gov-600/30">
                      Demo file selected: {req.uploadedFileName}
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      <label className="cursor-pointer font-semibold text-gov-600 underline">
                        Replace
                        <input
                          type="file"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0]?.name
                            if (f) setDocFile(req.id, f)
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setDocFile(req.id, null)}
                        className="font-semibold text-red-700 underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded border-2 border-gov-600 bg-white px-3.5 py-1.5 text-sm font-semibold text-gov-600 hover:bg-gov-50">
                    <Icon name="upload" className="h-4 w-4" />
                    Select demo file
                    <input
                      type="file"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0]?.name
                        if (f) setDocFile(req.id, f)
                      }}
                    />
                  </label>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- Review Step ---------- */

function ReviewCard({
  title,
  sourceRef,
  onEdit,
  children,
}: {
  title: string
  sourceRef: string
  onEdit: () => void
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border border-slate-300 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-lg font-bold text-gov-800">{title}</h3>
          <p className="text-xs text-slate-500">{sourceRef}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="rounded border border-gov-600 bg-white px-3 py-1 text-sm font-semibold text-gov-600 hover:bg-gov-50"
        >
          Edit
        </button>
      </div>
      <div className="mt-3 text-[15px] text-slate-800">{children}</div>
    </section>
  )
}

function KV({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-slate-900">{value && value.trim() ? value : '—'}</dd>
    </div>
  )
}

export function StepReview({
  state,
  slateMeta,
  onEditStep,
}: {
  state: MedicaidFormState
  slateMeta: SlateMeta
  onEditStep: (stepId: StepId) => void
}) {
  const flags = computeRouteFlags(state)
  const steps = getActiveSteps(state)
  const evidence = deriveEvidenceRequirements(state, slateMeta)
  const applying = getApplyingMembers(state)

  const routeLabel = flags.mspOnly
    ? 'Medicare Savings Program (MSP) Only — Sections E, F, H, I & Supplement A skipped'
    : flags.needsNursingHomeSections
      ? 'Full Medicaid + Supplement A (Sections A–G, including Nursing Home 60-month look-back)'
      : flags.needsSupplementA
        ? 'Full Medicaid + Supplement A (Sections A–E)'
        : 'Standard Medicaid Application (DOH-4220 Sections A–J)'

  const yesNo = (v: string) => (v === 'yes' ? 'Yes' : v === 'no' ? 'No' : 'Not answered')

  return (
    <div className="space-y-5">
      <SectionCallout tone="info" title="Review your answers before signing">
        <p>
          <strong>Active route ({steps.length} steps):</strong> {routeLabel}
        </p>
        <p className="text-sm text-slate-600">
          Select <strong>Edit</strong> on any category to update an answer. Changing an answer that affects eligibility routing or Supplement A will automatically recalculate your required steps and documents.
        </p>
      </SectionCallout>

      {/* About you */}
      <ReviewCard
        title="About you"
        sourceRef="DOH-4220 Section A, p. 1"
        onEdit={() => onEditStep('about_you')}
      >
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KV
            label="Full legal name"
            value={[state.sectionA.firstName, state.sectionA.middleInitial, state.sectionA.lastName]
              .filter(Boolean)
              .join(' ')}
          />
          <KV label="Primary phone" value={`${state.sectionA.primaryPhone} (${state.sectionA.primaryPhoneType})`} />
          <KV
            label="Languages"
            value={`Speak: ${state.sectionA.languageSpeak || '—'} · Read: ${state.sectionA.languageRead || '—'}`}
          />
          <KV
            label="Home address"
            value={
              state.sectionA.isHomeless
                ? 'Homeless (no fixed home address)'
                : [
                    state.sectionA.homeStreet,
                    state.sectionA.homeApt ? `Apt ${state.sectionA.homeApt}` : '',
                    `${state.sectionA.homeCity}, ${state.sectionA.homeState} ${state.sectionA.homeZip}`,
                    state.sectionA.homeCounty,
                  ]
                    .filter(Boolean)
                    .join(' · ')
            }
          />
          <KV
            label="Alternative notice format"
            value={state.sectionA.alternativeNoticeFormat || 'Standard notice'}
          />
          <KV
            label="Optional contact person"
            value={state.sectionA.hasContactPerson ? state.sectionA.contactPerson.name : 'None'}
          />
        </dl>
      </ReviewCard>

      {/* Household */}
      <ReviewCard
        title={`Household (${state.householdMembers.length} listed, ${applying.length} applying)`}
        sourceRef="DOH-4220 Section B, pp. 2–3"
        onEdit={() => onEditStep('household_roster')}
      >
        <ul className="divide-y divide-slate-200">
          {state.householdMembers.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <p className="font-semibold">
                  {m.fullLegalName} <span className="font-normal text-slate-600">({m.relationshipToBox1})</span>
                </p>
                <p className="text-xs text-slate-600">
                  DOB: {m.dateOfBirth || '—'} · Sex: {m.sex || '—'} · Pregnant: {yesNo(m.isPregnant)} · Citizenship:{' '}
                  {m.citizenshipStatus || '—'}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  m.isApplying === 'yes' ? 'bg-gov-50 text-gov-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {m.isApplying === 'yes' ? 'Applying' : 'Not applying'}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
          <span>
            <strong>Household veteran:</strong> {yesNo(state.anyoneInHouseholdVeteran)}
            {state.anyoneInHouseholdVeteran === 'yes' && state.veteranName ? ` (${state.veteranName})` : ''}
          </span>
          <button
            type="button"
            onClick={() => onEditStep('household_details')}
            className="text-sm font-semibold text-gov-600 underline"
          >
            Edit member details
          </button>
        </div>
      </ReviewCard>

      {/* Income & Work */}
      <ReviewCard
        title="Income, work, school, and support costs"
        sourceRef="DOH-4220 Section C, p. 4"
        onEdit={() => onEditStep('income')}
      >
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <KV
            label="Earnings from work"
            value={
              state.sectionC.noEarningsFromWork
                ? 'None'
                : state.sectionC.earnings
                    .map((r) => `${r.personName}: $${r.amountBeforeTaxes} (${r.frequency}) — ${r.typeOrSource}`)
                    .join('; ')
            }
          />
          <KV
            label="Unearned income"
            value={
              state.sectionC.noUnearnedIncome
                ? 'None'
                : state.sectionC.unearned
                    .map((r) => `${r.personName}: $${r.amountBeforeTaxes} (${r.frequency}) — ${r.typeOrSource}`)
                    .join('; ')
            }
          />
          <KV label="Changed/stopped job (last 3 mos)" value={yesNo(state.sectionC.changedOrStoppedJobLast3Months)} />
          <KV label="Student" value={yesNo(state.sectionC.isStudent)} />
          <KV label="Pays for child/disabled adult care" value={yesNo(state.sectionC.paysForCare)} />
          <KV label="Family Planning Services only interest" value={yesNo(state.sectionC.interestedInFamilyPlanningOnly)} />
          <KV label="Court-ordered support" value={yesNo(state.sectionC.paysCourtOrderedSupport)} />
        </dl>
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onEditStep('work_school_support')}
            className="text-sm font-semibold text-gov-600 underline"
          >
            Edit work, school &amp; support questions
          </button>
        </div>
      </ReviewCard>

      {/* Health insurance */}
      <ReviewCard
        title="Health insurance"
        sourceRef="DOH-4220 Section D, p. 5"
        onEdit={() => onEditStep('health_insurance')}
      >
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KV
            label="Has Medicare"
            value={`${yesNo(state.sectionD.hasMedicare)}${state.sectionD.applyingForMspOnly ? ' (MSP-only)' : ''}`}
          />
          <KV label="Other commercial/LTC insurance" value={yesNo(state.sectionD.hasOtherCommercialInsurance)} />
          <KV label="Job offers health insurance" value={yesNo(state.sectionD.jobOffersHealthInsurance)} />
        </dl>
      </ReviewCard>

      {/* Housing & Care (if active) */}
      {!flags.skipHousingAndCare && (
        <ReviewCard
          title="Housing and care needs"
          sourceRef="DOH-4220 Sections E–F, p. 5"
          onEdit={() => onEditStep('housing_and_care')}
        >
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <KV label="Monthly housing payment" value={state.sectionE.monthlyHousingPayment ? `$${state.sectionE.monthlyHousingPayment}` : '$0'} />
            <KV label="Separate water payment" value={state.sectionE.paysWaterSeparately === 'yes' ? `$${state.sectionE.waterAmount} (${state.sectionE.waterFrequency})` : 'No'} />
            <KV label="Free housing as part of pay" value={yesNo(state.sectionE.receivesFreeHousingAsPay)} />
            <KV label="Facility / nursing home care (F.1)" value={yesNo(state.sectionF.inFacilityOrNursingHome)} />
            <KV label="Blind, disabled, or chronically ill (F.2)" value={yesNo(state.sectionF.isBlindDisabledOrChronicallyIll)} />
          </dl>
        </ReviewCard>
      )}

      {/* Medical bills & Health */}
      <ReviewCard
        title="Medical bills and health circumstances"
        sourceRef="DOH-4220 Section G, p. 6"
        onEdit={() => onEditStep('medical_bills_health')}
      >
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KV
            label="Bills in past 3 months"
            value={
              state.sectionG.hasRecentMedicalBills === 'yes'
                ? `Yes (${state.sectionG.recentBillsName} — ${state.sectionG.recentBillsMonths})`
                : yesNo(state.sectionG.hasRecentMedicalBills)
            }
          />
          <KV label="Older unpaid bills" value={yesNo(state.sectionG.hasOlderUnpaidMedicalBills)} />
          <KV label="Moved into county (past 3 mos)" value={yesNo(state.sectionG.movedIntoCountyPast3Months)} />
          <KV label="Pending injury lawsuit" value={yesNo(state.sectionG.hasPendingInjuryLawsuit)} />
          <KV label="Workers’ Comp / third-party injury" value={yesNo(state.sectionG.hasWorkersCompOrCausedInjury)} />
        </dl>
      </ReviewCard>

      {/* Section H */}
      {!flags.skipAbsentParentSpouse && (
        <ReviewCard
          title="Parent or spouse outside the household"
          sourceRef="DOH-4220 Section H, p. 6"
          onEdit={() => onEditStep('absent_parent_spouse')}
        >
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <KV label="Deceased parent or spouse" value={yesNo(state.sectionH.spouseOrParentDeceased)} />
            <KV
              label="Parent outside home"
              value={
                state.sectionH.parentLivesOutsideHome === 'yes' && state.sectionH.parentGoodCauseFear
                  ? 'Yes (Good Cause claimed)'
                  : yesNo(state.sectionH.parentLivesOutsideHome)
              }
            />
            <KV
              label="Spouse outside home"
              value={
                state.sectionH.marriedToSpouseOutsideHome === 'yes' && state.sectionH.spouseGoodCauseFear
                  ? 'Yes (Good Cause claimed)'
                  : yesNo(state.sectionH.marriedToSpouseOutsideHome)
              }
            />
          </dl>
        </ReviewCard>
      )}

      {/* Section I */}
      {!flags.skipHealthPlan && (
        <ReviewCard
          title="Health plan"
          sourceRef="DOH-4220 Section I, p. 7"
          onEdit={() => onEditStep('health_plan')}
        >
          {state.sectionI.aianOptOutOfHealthPlan ? (
            <p>American Indian/Alaska Native health plan opt-out selected.</p>
          ) : (
            <ul className="space-y-1">
              {applying.map((m) => {
                const c = state.sectionI.choices[m.id]
                return (
                  <li key={m.id}>
                    <strong>{m.fullLegalName}:</strong> {c?.planName || 'No plan selected (may be auto-enrolled)'}
                    {c?.preferredDoctorOrClinic ? ` · Provider: ${c.preferredDoctorOrClinic}` : ''}
                  </li>
                )
              })}
            </ul>
          )}
        </ReviewCard>
      )}

      {/* Supplement A Summary */}
      {flags.needsSupplementA && (
        <ReviewCard
          title="Supplement A — Resources, Care Type, and Property"
          sourceRef="Supplement A (DOH-5178A) Sections A–E"
          onEdit={() => onEditStep('supp_applicant_spouse')}
        >
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <KV
              label="Care & services requested"
              value={
                state.supplementA.careServiceType === 'nursing_home'
                  ? 'Institutionalized — Nursing Home Care (60-month look-back)'
                  : state.supplementA.careServiceType === 'community_ltc'
                    ? 'Community-based long-term care services'
                    : 'General Medicaid (attestation)'
              }
            />
            <KV label="Chronically ill / Certified blind" value={`Chronically ill: ${yesNo(state.supplementA.isChronicallyIll)} · Blind: ${yesNo(state.supplementA.isCertifiedBlind)}`} />
            <KV label="Bank / retirement accounts" value={`${state.supplementA.bankAccounts.length} bank · ${state.supplementA.retirementAccounts.length} retirement`} />
            <KV label="Investments / life insurance" value={`${state.supplementA.investments.length} investments · ${state.supplementA.lifeInsurance.length} policies`} />
            <KV label="Home ownership & equity" value={state.supplementA.ownsHomeOrLifeEstate === 'yes' ? `Yes ($${state.supplementA.homeEquityValue || '0'})` : 'No'} />
            <KV label="Other real property" value={yesNo(state.supplementA.ownsOtherRealProperty)} />
          </dl>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <button type="button" onClick={() => onEditStep('supp_care_services')} className="font-semibold text-gov-600 underline">Edit Care Type</button>
            <button type="button" onClick={() => onEditStep('supp_bank_retirement')} className="font-semibold text-gov-600 underline">Edit Bank/IRA</button>
            <button type="button" onClick={() => onEditStep('supp_investments_insurance')} className="font-semibold text-gov-600 underline">Edit Investments</button>
            <button type="button" onClick={() => onEditStep('supp_burial_trusts_vehicles')} className="font-semibold text-gov-600 underline">Edit Burial/Trusts/Vehicles</button>
            <button type="button" onClick={() => onEditStep('supp_home_property')} className="font-semibold text-gov-600 underline">Edit Property</button>
          </div>
        </ReviewCard>
      )}

      {/* Supplement A Nursing Home F–G Summary */}
      {flags.needsNursingHomeSections && (
        <ReviewCard
          title="Supplement A — Asset Transfers, Facility Deposits, and Tax Returns"
          sourceRef="Supplement A (DOH-5178A) Sections F–G, p. 7"
          onEdit={() => onEditStep('supp_asset_transfers')}
        >
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <KV label="Asset transfers (60 mos)" value={`${yesNo(state.supplementA.transferredAssets60Months)} (${state.supplementA.assetTransfers.length} listed)`} />
            <KV label="Trust transfers (60 mos)" value={yesNo(state.supplementA.trustTransfer60Months)} />
            <KV label="Facility deposit given" value={yesNo(state.supplementA.gaveFacilityDeposit)} />
            <KV label="Filed U.S. tax returns (last 4 yrs)" value={yesNo(state.supplementA.filedUsTaxReturnsLast4Years)} />
          </dl>
          <div className="mt-2">
            <button type="button" onClick={() => onEditStep('supp_tax_returns')} className="text-sm font-semibold text-gov-600 underline">
              Edit Tax Returns (Section G)
            </button>
          </div>
        </ReviewCard>
      )}

      {/* Supporting documents summary */}
      <ReviewCard
        title={`Supporting documents (${evidence.length} item${evidence.length === 1 ? '' : 's'})`}
        sourceRef="DOH-4220I pp. 4–6 & Supplement A Proof Rules"
        onEdit={() => onEditStep('supporting_documents')}
      >
        <ul className="space-y-1.5 text-sm">
          {evidence.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{e.title}</span>
              {e.status === 'verified' ? (
                <span className="font-semibold text-brand-700">✓ Verified via Slate</span>
              ) : e.status === 'uploaded' ? (
                <span className="font-semibold text-gov-700">📄 {e.uploadedFileName}</span>
              ) : (
                <span className="font-semibold text-amber-800">Missing</span>
              )}
            </li>
          ))}
        </ul>
      </ReviewCard>
    </div>
  )
}

/* ---------- Sign and Submit Step ---------- */

export function StepSignAndSubmit({
  state,
  setState,
  errors,
  signatureInvalidated,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
  signatureInvalidated: boolean
}) {
  const j = state.sectionJ
  const flags = computeRouteFlags(state)

  const patchJ = (patch: Partial<typeof j>) =>
    setState((prev) => ({ ...prev, sectionJ: { ...prev.sectionJ, ...patch } }))

  return (
    <div className="space-y-8">
      {signatureInvalidated && (
        <SectionCallout tone="warning" title="Your answers changed — please re-sign">
          <p>
            You edited one or more answers after signing. Because signatures certify the current answers on this application, please re-confirm and re-sign below before submitting.
          </p>
        </SectionCallout>
      )}

      {/* Terms, Rights and Responsibilities (DOH-4220 pp. 8-9) */}
      <section className="space-y-3 rounded-lg border border-slate-300 bg-white p-4 sm:p-5">
        <h3 className="text-lg font-bold text-gov-800">
          TERMS, RIGHTS AND RESPONSIBILITIES (DOH-4220, pp. 8–9)
        </h3>
        <div className="max-h-72 space-y-3 overflow-y-auto rounded border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
          <p>
            By completing and signing this application, I am applying for Medicaid. I understand that this application and other supporting information will be sent to the program(s) for which I want to apply. I agree to the release of personal and financial information from this application and any other information needed to determine eligibility for these programs. I understand that I may be asked for more information. I agree to immediately report any changes to the information on this application.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>I understand that I must provide the information needed to prove my eligibility for each program. If I have been unable to get the information for Medicaid, I will tell the local department of social services.</li>
            <li>I understand that workers from the programs for which family members or I have applied may check the information given by me for this application. The agencies that run these programs will keep this information confidential according to 42 U.S.C. 1396a(a)(7) and 42 CFR 431.300-431.307, and any federal and state laws and regulations.</li>
            <li>I understand that Medicaid will not pay medical expenses that insurance or another person is supposed to pay, and that if I am applying for Medicaid, I am giving to the agency all of my rights to pursue and receive medical support from a spouse or parents of persons under 21 years old and my right to pursue and receive third party payments for the entire time I am in receipt of benefits.</li>
            <li>I will file any claims for health or accident insurance benefits or any other resources to which I am entitled. I understand that I have the right to claim good cause not to cooperate in using health insurance if its use could cause harm to my health or safety or to the health and safety of someone I am legally responsible for.</li>
            <li>I understand that my eligibility for Medicaid will not be affected by my race, color, or national origin.</li>
            <li>I understand that anyone who knowingly lies or hides the truth in order to receive services under these programs is committing a crime and subject to federal and state penalties and may have to repay the amount of benefits received and pay civil penalties.</li>
          </ul>
          <p>
            <strong>Social Security Numbers (SSNs):</strong> SSNs are required for all applicants, unless the person is a non-qualified non-citizen (42 U.S.C. 1320b-7(a); 42 CFR 435.910). SSNs are not required for members of my family who are not applying for benefits.
          </p>
          <p>
            <strong>Medicaid Managed Care &amp; Release of Medical Information:</strong> I understand that if I, and any members of my family who are applying, are found eligible for Medicaid and are required to be in a managed care health plan, I and any eligible family members who applied will be enrolled in the health plan I choose. I consent to the release of medical information as reasonably necessary for treatment, payment, or health care operations, including HIV, mental health, or alcohol and substance abuse information to the extent permitted by law, until I revoke this consent.
          </p>
          <p>
            <strong>Notice of Nondiscrimination Policy:</strong> The Medicaid program complies with applicable Federal civil rights laws and state laws and does not discriminate on the basis of race, color, national origin, creed/religion, sex, age, marital/family status, disability, gender identity, sexual orientation, military status, domestic violence victim status, and/or retaliation.
          </p>
        </div>

        <div id="secJ-terms" tabIndex={-1} className="pt-1 outline-none">
          <CheckboxField
            label="I have read and understand the Terms, Rights and Responsibilities included in this application booklet. I certify under penalty of perjury that everything on this application is the truth as best I know."
            checked={j.readTermsAndRights}
            onChange={(checked) => patchJ({ readTermsAndRights: checked })}
          />
          <FieldError fieldId="secJ-terms" errors={errors} />
        </div>
      </section>

      {/* Section J Signature */}
      <fieldset className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">SECTION J — Signature</legend>
        <p className="text-[15px] text-slate-700">
          I agree to have the information on this application and on the annual renewal shared only among Medicaid, the health plans indicated in Section I, the local department of social services, and the organization providing the application assistance. I also consent to sharing this information with any school-based health center that provides services to the applicant(s). Each applying adult must sign this application in the space below.
        </p>

        <div className="space-y-4">
          {j.adultSignatures.map((sig) => (
            <div key={sig.id} className="grid grid-cols-1 gap-4 rounded border border-slate-200 bg-slate-50 p-4 sm:grid-cols-6">
              <TextField
                id={`sig-${sig.id}-name`}
                label={`Signature of adult applicant or authorized representative — ${sig.signerLabel}`}
                placeholder="Type full legal name (demo signature)"
                value={sig.signatureName}
                onChange={(v) =>
                  patchJ({
                    adultSignatures: j.adultSignatures.map((s) =>
                      s.id === sig.id ? { ...s, signatureName: v } : s,
                    ),
                  })
                }
                errors={errors}
                required
                className="sm:col-span-4"
              />
              <TextField
                id={`sig-${sig.id}-date`}
                label="Date"
                type="date"
                value={sig.dateSigned}
                onChange={(v) =>
                  patchJ({
                    adultSignatures: j.adultSignatures.map((s) =>
                      s.id === sig.id ? { ...s, dateSigned: v } : s,
                    ),
                  })
                }
                errors={errors}
                required
                className="sm:col-span-2"
              />
            </div>
          ))}
        </div>

        <div className="rounded bg-slate-50 p-3 text-xs text-slate-600">
          <strong>Health Care Proxy:</strong> Health Care Proxy laws allow you to choose someone you trust to make health care decisions for you if you can’t make them for yourself (a health care agent).
        </div>
      </fieldset>

      {/* Supplement A Sections H & I */}
      {flags.needsSupplementA && (
        <fieldset className="space-y-5 rounded-lg border-2 border-gov-600/40 bg-gov-50/40 p-4 sm:p-5">
          <legend className="px-2 text-lg font-bold text-gov-800">
            Supplement A (DOH-5178A) — Section H (Important Information) &amp; Section I (Certification and Authorization)
          </legend>

          <div className="space-y-3 rounded border border-slate-200 bg-white p-4 text-sm text-slate-800">
            <h4 className="font-bold text-gov-800">H. Important Information</h4>
            <p>
              <strong>Liens on Real Property:</strong> Upon receipt of Medicaid, a lien may be filed and a recovery may be made against your real property under certain circumstances if you are in a medical institution and not expected to return home. Medicaid paid on your behalf may be recovered from persons who had legal responsibility for your support at the time medical services were obtained. Medicaid may also recover the cost of services and premiums incorrectly paid.
            </p>
            <p>
              <strong>Transfer of Assets:</strong> Federal and State laws provide that an individual may be found ineligible for nursing facility services for a period of time if an individual or an individual’s spouse transfers an asset for less than fair market value within the look-back period. The look-back period is the 60 months immediately prior to the date an individual is both institutionalized and has applied for Medicaid.
            </p>
            <p>
              <strong>Annuities:</strong> As a condition of Medicaid coverage for nursing facility services, applicants are required to disclose a description of any interest the individual or the individual’s spouse has in an annuity, regardless of whether the annuity is irrevocable or a countable resource. Certain annuity transactions within the look-back period may be treated as a transfer unless the State is named remainder beneficiary in the first position (or second position after a community spouse or minor/disabled child).
            </p>
          </div>

          <div className="space-y-3 rounded border border-slate-200 bg-white p-4">
            <h4 className="font-bold text-gov-800">I. Certification and Authorization</h4>
            <p className="text-[15px] text-slate-800">
              I certify under penalty of perjury, that the information on this form is correct and complete to the best of my knowledge. I understand that I must report any changes in this information within 10 days of the change. If eligibility depends on the amount of my and my spouse’s resources, by signing this application we authorize verification of our resources with financial institutions for the purpose of determining eligibility. Both spouses must sign below. This authorization will end if my application for Medicaid is denied, or I am no longer eligible for Medicaid, or I/we revoke this authorization in a written statement to my local Department of Social Services.
            </p>

            <div id="suppI-cert" tabIndex={-1} className="pt-1 outline-none">
              <CheckboxField
                label="I certify under penalty of perjury that the information on Supplement A is correct and complete to the best of my knowledge, and authorize verification of resources as stated above."
                checked={j.suppCertificationAgreed}
                onChange={(checked) => patchJ({ suppCertificationAgreed: checked })}
              />
              <FieldError fieldId="suppI-cert" errors={errors} />
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-6">
              <TextField
                id="suppI-appSig"
                label="SIGNATURE OF APPLICANT / REPRESENTATIVE"
                placeholder="Type full legal name (demo signature)"
                value={j.suppApplicantSignature}
                onChange={(v) => patchJ({ suppApplicantSignature: v })}
                errors={errors}
                required
                className="sm:col-span-4"
              />
              <TextField
                id="suppI-appDate"
                label="DATE SIGNED"
                type="date"
                value={j.suppApplicantDate}
                onChange={(v) => patchJ({ suppApplicantDate: v })}
                errors={errors}
                required
                className="sm:col-span-2"
              />

              {flags.requiresSpouseSupplementSignature && (
                <>
                  <TextField
                    id="suppI-spouseSig"
                    label="SIGNATURE OF APPLICANT’S SPOUSE"
                    placeholder="Type spouse’s full legal name (demo signature)"
                    value={j.suppSpouseSignature}
                    onChange={(v) => patchJ({ suppSpouseSignature: v })}
                    errors={errors}
                    required
                    className="sm:col-span-4"
                  />
                  <TextField
                    id="suppI-spouseDate"
                    label="DATE SIGNED"
                    type="date"
                    value={j.suppSpouseDate}
                    onChange={(v) => patchJ({ suppSpouseDate: v })}
                    errors={errors}
                    required
                    className="sm:col-span-2"
                  />
                </>
              )}
            </div>
          </div>
        </fieldset>
      )}
    </div>
  )
}
