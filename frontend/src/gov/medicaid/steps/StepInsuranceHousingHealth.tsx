import { computeRouteFlags, getApplyingMembers } from '../routing.ts'
import { nextRowId } from '../types.ts'
import type {
  HealthPlanChoice,
  MedicaidFormState,
  StepValidationError,
  WaterFrequency,
} from '../types.ts'
import {
  CheckboxField,
  FieldError,
  SectionCallout,
  SelectField,
  TextField,
  YesNoField,
} from '../uiPrimitives.tsx'

export function StepHealthInsurance({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  errors: StepValidationError[]
}) {
  const d = state.sectionD
  const flags = computeRouteFlags(state)
  const patchD = (patch: Partial<typeof d>) =>
    setState((prev) => ({ ...prev, sectionD: { ...prev.sectionD, ...patch } }))

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION D — Health Insurance">
        <p>You and your family may still be eligible even if you have other health insurance.</p>
      </SectionCallout>

      {/* Q1 Medicare + MSP-only routing */}
      <div className="space-y-3">
        <YesNoField
          id="secD-q1"
          legend="1. Does anyone who is applying have Medicare?"
          value={d.hasMedicare}
          onChange={(v) =>
            patchD({ hasMedicare: v, applyingForMspOnly: v === 'yes' ? d.applyingForMspOnly : false })
          }
          proofTag={d.hasMedicare === 'yes'}
          errors={errors}
          required
          help="If yes, include a copy of your card (red, white and blue card), for each Medicare beneficiary. Complete the rest of this application and complete Supplement A."
        />

        {d.hasMedicare === 'yes' && (
          <div className="space-y-3 rounded-md border border-gov-600/40 bg-gov-50 p-4">
            <CheckboxField
              id="secD-mspOnly"
              label="I am applying for the Medicare Savings Program (MSP) only"
              help="Note: If you are applying for the Medicare Savings Program (MSP) only, go to Section G. You do NOT need to complete Supplement A."
              checked={d.applyingForMspOnly}
              onChange={(checked) => patchD({ applyingForMspOnly: checked })}
            />
            {d.applyingForMspOnly ? (
              <p className="text-sm font-semibold text-gov-800">
                MSP-only route active: Next will jump directly to Section G (Medical bills and health circumstances), skipping Sections E, F, H, I, and Supplement A.
              </p>
            ) : (
              <p className="text-sm text-slate-700">
                Because an applicant has Medicare and is applying for full Medicaid (not MSP-only), Section I (Health plan selection) will be skipped and Supplement A will be added to your steps.
              </p>
            )}
          </div>
        )}

        {d.hasMedicare === 'no' && (
          <SectionCallout tone={flags.anyApplyingAge65OrOlder ? 'warning' : 'info'}>
            <p className="text-sm">
              If no, and you have Chronic Renal Failure (End Stage Renal Disease/ESRD) or Amyotrophic Lateral Sclerosis (ALS), or you are 65 years of age or older, or turning age 65 within three months, and do not have Medicare, you must apply for Medicare and show proof of application. Some people are required to apply for MEDICARE as a condition of eligibility for Medicaid.
            </p>
          </SectionCallout>
        )}
      </div>

      {/* Q2 Commercial / LTC Insurance */}
      <div className="space-y-3">
        <YesNoField
          id="secD-q2"
          legend="2. Does anyone who is applying already have other commercial health insurance, including long term care insurance?"
          help="If yes, you must send a copy of the front and back of the insurance card with this application."
          value={d.hasOtherCommercialInsurance}
          onChange={(v) => patchD({ hasOtherCommercialInsurance: v })}
          proofTag={d.hasOtherCommercialInsurance === 'yes'}
          errors={errors}
          required
        />

        {d.hasOtherCommercialInsurance === 'yes' && (
          <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <TextField
              id="secD-q2-insured"
              label="Name of Insured (primary):"
              value={d.commercialInsuredName}
              onChange={(v) => patchD({ commercialInsuredName: v })}
              errors={errors}
              required
            />
            <TextField
              id="secD-q2-covered"
              label="Persons Covered:"
              value={d.commercialPersonsCovered}
              onChange={(v) => patchD({ commercialPersonsCovered: v })}
              errors={errors}
              required
            />
            <TextField
              id="secD-q2-cost"
              label="Cost of Policy:"
              value={d.commercialPolicyCost}
              onChange={(v) => patchD({ commercialPolicyCost: v })}
              placeholder="e.g., $180/month"
            />
            <TextField
              id="secD-q2-endDate"
              label="End date of coverage, if ending soon"
              type="date"
              value={d.commercialEndDate}
              onChange={(v) => patchD({ commercialEndDate: v })}
            />
          </div>
        )}
      </div>

      {/* Q3 Employer Health Insurance */}
      <YesNoField
        id="secD-q3"
        legend="3. Does your current job offer health insurance? We may be able to help pay for it."
        help="If yes, a “Request for Information Employer Sponsored Health Insurance” form will be sent to you."
        value={d.jobOffersHealthInsurance}
        onChange={(v) => patchD({ jobOffersHealthInsurance: v })}
        errors={errors}
        required
      />
    </div>
  )
}

export function StepHousingAndCare({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  errors: StepValidationError[]
}) {
  const e = state.sectionE
  const f = state.sectionF
  const flags = computeRouteFlags(state)

  const patchE = (patch: Partial<typeof e>) =>
    setState((prev) => ({ ...prev, sectionE: { ...prev.sectionE, ...patch } }))
  const patchF = (patch: Partial<typeof f>) =>
    setState((prev) => ({ ...prev, sectionF: { ...prev.sectionF, ...patch } }))

  return (
    <div className="space-y-8">
      {/* Section E */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">
          SECTION E — Housing Expenses
        </legend>

        <TextField
          id="secE-housing"
          label="1. Monthly housing payment such as rent or mortgage, including property taxes (just your share) $"
          value={e.monthlyHousingPayment}
          onChange={(v) => patchE({ monthlyHousingPayment: v })}
          placeholder="0.00"
          help="If you share your housing expenses or your rent is subsidized, please only tell us how much YOU pay toward your rent or mortgage."
          className="max-w-md"
        />

        <div className="space-y-3">
          <YesNoField
            id="secE-water"
            legend="2. Do you pay for water separately?"
            value={e.paysWaterSeparately}
            onChange={(v) => patchE({ paysWaterSeparately: v })}
            proofTag={e.paysWaterSeparately === 'yes'}
            errors={errors}
            required
          />
          {e.paysWaterSeparately === 'yes' && (
            <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <TextField
                id="secE-waterAmount"
                label="If you pay for water separately how much do you pay? $"
                value={e.waterAmount}
                onChange={(v) => patchE({ waterAmount: v })}
                errors={errors}
                proofTag
                required
              />
              <SelectField
                id="secE-waterFreq"
                label="How often do you pay?"
                value={e.waterFrequency}
                onChange={(v) => patchE({ waterFrequency: v as WaterFrequency })}
                errors={errors}
                required
                options={[
                  { value: '', label: 'Select…' },
                  { value: 'every_month', label: 'Every month' },
                  { value: 'twice_a_year', label: '2 times a year' },
                  { value: 'quarterly', label: 'Quarterly (4 times a year)' },
                  { value: 'once_a_year', label: 'Once a year' },
                ]}
              />
            </div>
          )}
        </div>

        <YesNoField
          id="secE-q3"
          legend="3. Do you receive free housing as part of your pay?"
          value={e.receivesFreeHousingAsPay}
          onChange={(v) => patchE({ receivesFreeHousingAsPay: v })}
          errors={errors}
          required
        />
      </fieldset>

      {/* Section F */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">
          SECTION F — Blind, Disabled, Chronically Ill or Nursing Home Care
        </legend>
        <p className="text-[15px] text-slate-700">
          These questions help us determine which program is best for the applicants. If no one is Blind, Disabled, Chronically Ill or in a Nursing Home, answer No and continue to Section G.
        </p>

        <YesNoField
          id="secF-q1"
          legend="1. Are you, or anyone who lives with you and is applying, in a residential treatment facility or receiving nursing home care in a hospital, nursing home or other medical institution?"
          help="If yes, finish completing this application AND complete Supplement A."
          value={f.inFacilityOrNursingHome}
          onChange={(v) => patchF({ inFacilityOrNursingHome: v })}
          errors={errors}
          required
        />

        <YesNoField
          id="secF-q2"
          legend="2. Are you or anyone who lives with you blind, disabled or chronically ill?"
          help="If yes, finish completing this application AND complete Supplement A."
          value={f.isBlindDisabledOrChronicallyIll}
          onChange={(v) => patchF({ isBlindDisabledOrChronicallyIll: v })}
          errors={errors}
          required
        />

        {flags.needsSupplementA && (
          <SectionCallout tone="warning" title="Supplement A (DOH-5178A) has been added to your application">
            <p>
              Based on your answers ({flags.supplementATriggers.join('; ')}), the conditional Supplement A screens have been added to your progress bar after Health plan.
            </p>
            {flags.needsNursingHomeSections && (
              <p className="font-semibold">
                Nursing home coverage detected: Supplement A Sections F (Asset Transfers &amp; Facility Deposits) and G (Tax Returns) are also included.
              </p>
            )}
          </SectionCallout>
        )}
      </fieldset>
    </div>
  )
}

export function StepMedicalBillsHealth({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  errors: StepValidationError[]
}) {
  const g = state.sectionG
  const patchG = (patch: Partial<typeof g>) =>
    setState((prev) => ({ ...prev, sectionG: { ...prev.sectionG, ...patch } }))

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION G — Additional Health Questions">
        <p>
          If you have paid or unpaid medical bills from the past three months, Medicaid may be able to pay for these costs.
        </p>
      </SectionCallout>

      {/* Q1 */}
      <div className="space-y-3">
        <YesNoField
          id="secG-q1"
          legend="1. Does anyone applying have paid or unpaid medical or prescription bills for this month or the three months before this month? Medicaid may be able to pay these bills or reimburse you."
          help="SEND PROOF of income for any month in the three-month period for which you have bills. If you have paid medical bills for which you are seeking reimbursement, you must send copies and proof of payment."
          value={g.hasRecentMedicalBills}
          onChange={(v) => patchG({ hasRecentMedicalBills: v })}
          proofTag={g.hasRecentMedicalBills === 'yes'}
          errors={errors}
          required
        />
        {g.hasRecentMedicalBills === 'yes' && (
          <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="secG-q1-name"
                label="If yes, name:"
                value={g.recentBillsName}
                onChange={(v) => patchG({ recentBillsName: v })}
                errors={errors}
                required
              />
              <TextField
                id="secG-q1-months"
                label="In which month(s) of the previous three months do you have medical bills?"
                value={g.recentBillsMonths}
                onChange={(v) => patchG({ recentBillsMonths: v })}
                placeholder="e.g., October 2026, November 2026"
                errors={errors}
                required
              />
            </div>
            <CheckboxField
              label="I have paid medical bills for which I am seeking reimbursement (copies and proof of payment required)"
              checked={g.recentBillsPaidSeekingReimbursement}
              onChange={(checked) => patchG({ recentBillsPaidSeekingReimbursement: checked })}
            />
          </div>
        )}
      </div>

      {/* Q2 */}
      <YesNoField
        id="secG-q2"
        legend="2. Do you, or anyone applying, have any unpaid medical or prescription bills older than the previous three months?"
        value={g.hasOlderUnpaidMedicalBills}
        onChange={(v) => patchG({ hasOlderUnpaidMedicalBills: v })}
        errors={errors}
        required
      />

      {/* Q3 */}
      <div className="space-y-3">
        <YesNoField
          id="secG-q3"
          legend="3. Have you, or anyone who lives with you and is applying, moved into this county from another state or New York State county within the past three months?"
          value={g.movedIntoCountyPast3Months}
          onChange={(v) => patchG({ movedIntoCountyPast3Months: v })}
          errors={errors}
          required
        />
        {g.movedIntoCountyPast3Months === 'yes' && (
          <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <TextField
              id="secG-q3-who"
              label="If yes, who?"
              value={g.movedWho}
              onChange={(v) => patchG({ movedWho: v })}
              errors={errors}
              required
            />
            <TextField
              id="secG-q3-state"
              label="Which state?"
              value={g.movedFromState}
              onChange={(v) => patchG({ movedFromState: v })}
            />
            <TextField
              id="secG-q3-county"
              label="Which county?"
              value={g.movedFromCounty}
              onChange={(v) => patchG({ movedFromCounty: v })}
            />
          </div>
        )}
      </div>

      {/* Q4 */}
      <div className="space-y-3">
        <YesNoField
          id="secG-q4"
          legend="4. Does anyone who is applying have a pending lawsuit due to an injury?"
          value={g.hasPendingInjuryLawsuit}
          onChange={(v) => patchG({ hasPendingInjuryLawsuit: v })}
          errors={errors}
          required
        />
        {g.hasPendingInjuryLawsuit === 'yes' && (
          <TextField
            id="secG-q4-who"
            label="If yes, who?"
            value={g.lawsuitWho}
            onChange={(v) => patchG({ lawsuitWho: v })}
            errors={errors}
            required
            className="max-w-md"
          />
        )}
      </div>

      {/* Q5 */}
      <div className="space-y-3">
        <YesNoField
          id="secG-q5"
          legend="5. Does anyone applying have a Workers’ Compensation case or an injury, illness, or disability that was caused by someone else (that could be covered by insurance)?"
          value={g.hasWorkersCompOrCausedInjury}
          onChange={(v) => patchG({ hasWorkersCompOrCausedInjury: v })}
          errors={errors}
          required
        />
        {g.hasWorkersCompOrCausedInjury === 'yes' && (
          <TextField
            id="secG-q5-who"
            label="If yes, who?"
            value={g.workersCompWho}
            onChange={(v) => patchG({ workersCompWho: v })}
            errors={errors}
            required
            className="max-w-md"
          />
        )}
      </div>
    </div>
  )
}

export function StepAbsentParentSpouse({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  errors: StepValidationError[]
}) {
  const h = state.sectionH
  const flags = computeRouteFlags(state)
  const patchH = (patch: Partial<typeof h>) =>
    setState((prev) => ({ ...prev, sectionH: { ...prev.sectionH, ...patch } }))

  const addParent = () =>
    patchH({
      absentParents: [
        ...h.absentParents,
        {
          id: nextRowId('absp'),
          childName: '',
          parentName: '',
          street: '',
          cityState: '',
          dateOfBirth: '',
          ssn: '',
        },
      ],
    })

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION H — Parent or Spouse Not Living with the Family or Deceased">
        <p>
          Pregnant applicants and families who are applying only for their children are NOT required to fill out this section. All other people who are applying and are age 21 or over must be willing to provide information about a parent of an applying minor or a spouse living outside the home to be eligible for health insurance, unless there is good cause. Children may still be eligible even if a parent is not willing to provide this information.
        </p>
        <p className="font-semibold">
          Good Cause: If you fear physical or emotional harm as a result of providing information about a parent or spouse not living in the home, you may be excused from providing this information. This is called Good Cause. You may be asked to show that you have a good reason for your fears.
        </p>
      </SectionCallout>

      {flags.sectionHExemptNotice && (
        <SectionCallout tone="slate" title="Optional for your household">
          <p>
            Based on Section B, all applying household members are pregnant or under age 19. Per DOH-4220 instructions, you are not required to complete Section H — you may leave it blank and click Next.
          </p>
        </SectionCallout>
      )}

      {/* Q1 */}
      <div className="space-y-3">
        <YesNoField
          id="secH-q1"
          legend="1. Is the spouse or parent of anyone applying deceased? (If spouse or parent is deceased go to question 3.)"
          value={h.spouseOrParentDeceased}
          onChange={(v) => patchH({ spouseOrParentDeceased: v })}
          errors={errors}
          required={!flags.sectionHExemptNotice}
        />
        {h.spouseOrParentDeceased === 'yes' && (
          <TextField
            id="secH-q1-name"
            label="If yes, name of applicant with deceased parent or spouse"
            value={h.deceasedApplicantName}
            onChange={(v) => patchH({ deceasedApplicantName: v })}
            errors={errors}
            required
            className="max-w-md"
          />
        )}
      </div>

      {/* Q2 */}
      {h.spouseOrParentDeceased !== 'yes' && (
        <div className="space-y-3">
          <YesNoField
            id="secH-q2"
            legend="2. Does a parent of any applying child live outside the home? (If no, skip to question 3)"
            value={h.parentLivesOutsideHome}
            onChange={(v) => patchH({ parentLivesOutsideHome: v })}
            errors={errors}
            required={!flags.sectionHExemptNotice}
          />

          {h.parentLivesOutsideHome === 'yes' && (
            <div id="secH-q2-details" tabIndex={-1} className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4 outline-none">
              <div className="rounded border border-amber-300 bg-amber-50 p-3">
                <CheckboxField
                  label="If you fear physical or emotional harm if you provide information about a parent who does not live in the home, check this box."
                  checked={h.parentGoodCauseFear}
                  onChange={(checked) => patchH({ parentGoodCauseFear: checked })}
                />
              </div>

              <FieldError fieldId="secH-q2-details" errors={errors} />

              {!h.parentGoodCauseFear && (
                <div className="space-y-4">
                  {h.absentParents.map((row, idx) => (
                    <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-gov-800">Absent Parent {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            patchH({ absentParents: h.absentParents.filter((x) => x.id !== row.id) })
                          }
                          className="text-sm font-semibold text-red-700 underline"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <TextField
                          id={`absp-${row.id}-child`}
                          label="Child’s Name"
                          value={row.childName}
                          onChange={(v) =>
                            patchH({
                              absentParents: h.absentParents.map((x) =>
                                x.id === row.id ? { ...x, childName: v } : x,
                              ),
                            })
                          }
                        />
                        <TextField
                          id={`absp-${row.id}-parent`}
                          label="Name of parent living outside the home"
                          value={row.parentName}
                          onChange={(v) =>
                            patchH({
                              absentParents: h.absentParents.map((x) =>
                                x.id === row.id ? { ...x, parentName: v } : x,
                              ),
                            })
                          }
                        />
                        <TextField
                          id={`absp-${row.id}-street`}
                          label="Current or last known address — Street"
                          value={row.street}
                          onChange={(v) =>
                            patchH({
                              absentParents: h.absentParents.map((x) =>
                                x.id === row.id ? { ...x, street: v } : x,
                              ),
                            })
                          }
                        />
                        <TextField
                          id={`absp-${row.id}-city`}
                          label="City / State"
                          value={row.cityState}
                          onChange={(v) =>
                            patchH({
                              absentParents: h.absentParents.map((x) =>
                                x.id === row.id ? { ...x, cityState: v } : x,
                              ),
                            })
                          }
                        />
                        <TextField
                          id={`absp-${row.id}-dob`}
                          label="Date of Birth (if known)"
                          type="date"
                          value={row.dateOfBirth}
                          onChange={(v) =>
                            patchH({
                              absentParents: h.absentParents.map((x) =>
                                x.id === row.id ? { ...x, dateOfBirth: v } : x,
                              ),
                            })
                          }
                        />
                        <TextField
                          id={`absp-${row.id}-ssn`}
                          label="SSN (if known)"
                          value={row.ssn}
                          onChange={(v) =>
                            patchH({
                              absentParents: h.absentParents.map((x) =>
                                x.id === row.id ? { ...x, ssn: v } : x,
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addParent}
                    className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
                  >
                    + Add parent living outside the home
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Q3 */}
      <div className="space-y-3">
        <YesNoField
          id="secH-q3"
          legend="3. Is anyone applying still married to someone who lives outside the home?"
          value={h.marriedToSpouseOutsideHome}
          onChange={(v) => patchH({ marriedToSpouseOutsideHome: v })}
          errors={errors}
          required={!flags.sectionHExemptNotice}
        />
        {h.marriedToSpouseOutsideHome === 'yes' && (
          <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
            <TextField
              id="secH-q3-who"
              label="If yes, name of person applying who is still married:"
              value={h.marriedApplicantName}
              onChange={(v) => patchH({ marriedApplicantName: v })}
              errors={errors}
              required
            />

            <div className="rounded border border-amber-300 bg-amber-50 p-3">
              <CheckboxField
                label="If you fear physical or emotional harm if you provide information about a spouse who does not live in the home, check this box."
                checked={h.spouseGoodCauseFear}
                onChange={(checked) => patchH({ spouseGoodCauseFear: checked })}
              />
            </div>

            {!h.spouseGoodCauseFear && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="secH-q3-spouseName"
                  label="Legal name of spouse living outside of the home:"
                  value={h.absentSpouseName}
                  onChange={(v) => patchH({ absentSpouseName: v })}
                  errors={errors}
                  required
                  className="sm:col-span-2"
                />
                <TextField
                  id="secH-q3-street"
                  label="Current or last known address — Street"
                  value={h.absentSpouseStreet}
                  onChange={(v) => patchH({ absentSpouseStreet: v })}
                />
                <TextField
                  id="secH-q3-city"
                  label="City / State"
                  value={h.absentSpouseCityState}
                  onChange={(v) => patchH({ absentSpouseCityState: v })}
                />
                <TextField
                  id="secH-q3-dob"
                  label="Date of Birth (if known)"
                  type="date"
                  value={h.absentSpouseDob}
                  onChange={(v) => patchH({ absentSpouseDob: v })}
                />
                <TextField
                  id="secH-q3-ssn"
                  label="SSN (if known)"
                  value={h.absentSpouseSsn}
                  onChange={(v) => patchH({ absentSpouseSsn: v })}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function StepHealthPlan({
  state,
  setState,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
}) {
  const applying = getApplyingMembers(state)

  const updateChoice = (memberId: string, patch: Partial<HealthPlanChoice>) =>
    setState((prev) => {
      const current = prev.sectionI.choices[memberId] ?? {
        memberId,
        planName: '',
        preferredDoctorOrClinic: '',
        isCurrentProvider: false,
        obgyn: '',
      }
      return {
        ...prev,
        sectionI: {
          ...prev.sectionI,
          choices: {
            ...prev.sectionI.choices,
            [memberId]: { ...current, ...patch },
          },
        },
      }
    })

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION I — Health Plan Selection">
        <p>
          <strong>IMPORTANT:</strong> Most people with Medicaid must choose a health plan; if you don’t choose a health plan you may be automatically enrolled in one unless it is determined you are exempt. If you already know what plan you want, use this section for your plan choice.
        </p>
        <p className="text-sm text-slate-700">
          NOTE: If you or family members are found eligible for Medicaid, you will be enrolled in the health plan you choose. If you are an American Indian/Alaska Native you are not required to join a health plan; you can tell us you do not want to be in a health plan by calling or writing to your local department of social services or by checking the box below.
        </p>
      </SectionCallout>

      <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
        <CheckboxField
          id="secI-aianOptOut"
          label="American Indian/Alaska Native opt-out: I do not want to be enrolled in a Medicaid managed care health plan."
          checked={state.sectionI.aianOptOutOfHealthPlan}
          onChange={(checked) =>
            setState((prev) => ({
              ...prev,
              sectionI: { ...prev.sectionI, aianOptOutOfHealthPlan: checked },
            }))
          }
        />
      </div>

      {!state.sectionI.aianOptOutOfHealthPlan && (
        <div className="space-y-4">
          {applying.map((m, idx) => {
            const choice = state.sectionI.choices[m.id] ?? {
              memberId: m.id,
              planName: '',
              preferredDoctorOrClinic: '',
              isCurrentProvider: false,
              obgyn: '',
            }
            return (
              <fieldset
                key={m.id}
                className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-5"
              >
                <legend className="px-1 text-lg font-bold text-gov-800">
                  {m.fullLegalName.trim() || `Applying Person ${idx + 1}`}
                </legend>
                <div className="flex flex-wrap gap-6 text-sm text-slate-600">
                  <span>
                    <strong>Date of Birth:</strong> {m.dateOfBirth || '—'}
                  </span>
                  <span>
                    <strong>Social Security #:</strong>{' '}
                    {m.ssn ? `•••-••-${m.ssn.slice(-4)}` : m.ssnLast4Verified ? `•••-••-${m.ssnLast4Verified}` : 'Not provided'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField
                    id={`plan-${m.id}-name`}
                    label="Name of Health Plan You are Enrolling in"
                    value={choice.planName}
                    onChange={(v) => updateChoice(m.id, { planName: v })}
                    placeholder="e.g., Columbia Care Managed Health Plan"
                  />
                  <TextField
                    id={`plan-${m.id}-doc`}
                    label="Preferred Doctor or Health Center (optional)"
                    value={choice.preferredDoctorOrClinic}
                    onChange={(v) => updateChoice(m.id, { preferredDoctorOrClinic: v })}
                  />
                  <div className="flex items-end pb-1">
                    <CheckboxField
                      label="Check Box if Your Current Provider"
                      checked={choice.isCurrentProvider}
                      onChange={(checked) => updateChoice(m.id, { isCurrentProvider: checked })}
                    />
                  </div>
                  <TextField
                    id={`plan-${m.id}-obgyn`}
                    label="OB/GYN (optional)"
                    value={choice.obgyn}
                    onChange={(v) => updateChoice(m.id, { obgyn: v })}
                  />
                </div>
              </fieldset>
            )
          })}
        </div>
      )}
    </div>
  )
}
