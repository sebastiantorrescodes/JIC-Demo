import { computeRouteFlags } from '../routing.ts'
import { nextRowId } from '../types.ts'
import type {
  CareServiceType,
  MedicaidFormState,
  OwnershipType,
  PropertyCategory,
  StepValidationError,
  SupplementAState,
  YesNo,
} from '../types.ts'
import {
  CheckboxField,
  FieldError,
  SectionCallout,
  SelectField,
  SendProofTag,
  TextField,
  YesNoField,
} from '../uiPrimitives.tsx'

type SetState = React.Dispatch<React.SetStateAction<MedicaidFormState>>

function useSuppPatch(setState: SetState) {
  return (patch: Partial<SupplementAState>) =>
    setState((prev) => ({ ...prev, supplementA: { ...prev.supplementA, ...patch } }))
}

/* ---------- Screen 1: Section A (pp. 1–2) ---------- */

export function StepSuppApplicantSpouse({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)
  const flags = computeRouteFlags(state)

  const addApplicantRow = () =>
    patchS({
      applicants: [
        ...s.applicants,
        {
          id: nextRowId('supp_app'),
          legalLastName: '',
          legalFirstName: '',
          middleInitial: '',
          maritalStatus: '',
          ssn: '',
          dateOfBirth: '',
          dateOfDeath: '',
        },
      ],
    })

  return (
    <div className="space-y-6">
      <SectionCallout tone="warning" title="Supplement A (Supplement to Access NY Health Care Application DOH-4220)">
        <p>
          This Supplement must be completed if anyone who is applying is: Age 65 or older; Certified blind or certified disabled (of any age); Not certified disabled but chronically ill; or Institutionalized and applying for coverage of nursing home care (including care in a hospital equivalent to nursing home care).
        </p>
        <p className="text-sm">
          <strong>Triggered for this application by:</strong> {flags.supplementATriggers.join('; ')}.
        </p>
        <p className="text-sm">
          <strong>INSTRUCTIONS:</strong> Sections A through E must be completed and this Supplement must be signed. If you or anyone in your household is applying for coverage of nursing home care, you must also complete sections F through G.
        </p>
      </SectionCallout>

      {/* A.1 Applicants */}
      <fieldset id="suppA-applicants" tabIndex={-1} className="space-y-4 outline-none">
        <legend className="w-full border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          A. Applicant and Spouse Information — 1. Applicant(s) this Supplement is being completed for:
        </legend>
        <FieldError fieldId="suppA-applicants" errors={errors} />

        {s.applicants.map((app, idx) => (
          <div key={app.id} className="space-y-3 rounded-lg border border-slate-300 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gov-800">Supplement A Applicant {idx + 1}</span>
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => patchS({ applicants: s.applicants.filter((r) => r.id !== app.id) })}
                  className="text-sm font-semibold text-red-700 underline"
                >
                  Remove
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id={`suppApp-${app.id}-last`}
                label="Legal Last Name"
                value={app.legalLastName}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) =>
                      r.id === app.id ? { ...r, legalLastName: v } : r,
                    ),
                  })
                }
                className="sm:col-span-2"
              />
              <TextField
                id={`suppApp-${app.id}-first`}
                label="Legal First Name"
                value={app.legalFirstName}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) =>
                      r.id === app.id ? { ...r, legalFirstName: v } : r,
                    ),
                  })
                }
                className="sm:col-span-2"
              />
              <TextField
                id={`suppApp-${app.id}-mi`}
                label="MI"
                maxLength={2}
                value={app.middleInitial}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) =>
                      r.id === app.id ? { ...r, middleInitial: v } : r,
                    ),
                  })
                }
                className="sm:col-span-1"
              />
              <TextField
                id={`suppApp-${app.id}-marital`}
                label="Marital Status"
                placeholder="Single / Married / Widowed"
                value={app.maritalStatus}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) =>
                      r.id === app.id ? { ...r, maritalStatus: v } : r,
                    ),
                  })
                }
                className="sm:col-span-1"
              />
              <TextField
                id={`suppApp-${app.id}-ssn`}
                label="Social Security Number"
                value={app.ssn}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) => (r.id === app.id ? { ...r, ssn: v } : r)),
                  })
                }
                className="sm:col-span-2"
              />
              <TextField
                id={`suppApp-${app.id}-dob`}
                label="Date of Birth"
                type="date"
                value={app.dateOfBirth}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) =>
                      r.id === app.id ? { ...r, dateOfBirth: v } : r,
                    ),
                  })
                }
                className="sm:col-span-2"
              />
              <TextField
                id={`suppApp-${app.id}-dod`}
                label="If Deceased, List Date of Death"
                type="date"
                value={app.dateOfDeath}
                onChange={(v) =>
                  patchS({
                    applicants: s.applicants.map((r) =>
                      r.id === app.id ? { ...r, dateOfDeath: v } : r,
                    ),
                  })
                }
                className="sm:col-span-2"
              />
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addApplicantRow}
          className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
        >
          + Add another applicant to Supplement A
        </button>
      </fieldset>

      {/* Chronically ill / Certified Blind / MBI-WPD */}
      <div className="space-y-4">
        <p className="text-base font-bold text-gov-800">Is a person named above:</p>
        <YesNoField
          id="suppA-chronicallyIll"
          legend="Chronically ill?"
          help="(Examples of chronically ill would be unable to work for at least 12 months because of an illness or injury, or having an illness or disabling impairment that has lasted or is expected to last for 12 months.)"
          value={s.isChronicallyIll}
          onChange={(v) => patchS({ isChronicallyIll: v })}
          errors={errors}
          required
        />
        <YesNoField
          id="suppA-certifiedBlind"
          legend="Certified Blind by the Commission for the Blind and Visually Handicapped?"
          help="(If yes, send proof.)"
          proofTag={s.isCertifiedBlind === 'yes'}
          value={s.isCertifiedBlind}
          onChange={(v) => patchS({ isCertifiedBlind: v })}
          errors={errors}
          required
        />
        <YesNoField
          id="suppA-mbiWpd"
          legend="Interested in applying for the MBI-WPD program if disabled and working?"
          help="The Medicaid Buy-In for Working People with Disabilities (MBI-WPD) program offers Medicaid coverage to people who are disabled, working, and at least 16 years old but not yet 65 years old. The program allows higher income levels than the regular Medicaid program so working people with disabilities can earn more and keep their Medicaid coverage."
          value={s.interestedInMbiWpd}
          onChange={(v) => patchS({ interestedInMbiWpd: v })}
          errors={errors}
          required
        />
      </div>

      {/* Facility info (p. 2) */}
      <div className="space-y-3">
        <YesNoField
          id="suppA-inFacility"
          legend="Is an applicant living in a long-term care facility/nursing home, adult home, or assisted living facility?"
          value={s.applicantInFacility}
          onChange={(v) => patchS({ applicantInFacility: v })}
        />
        {s.applicantInFacility === 'yes' && (
          <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-700">
              If an applicant is living in a long-term care facility/nursing home, adult home, or assisted living facility, provide the following information.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id="suppA-fac-applicant"
                label="Name of Applicant who is in Facility"
                value={s.facilityApplicantName}
                onChange={(v) => patchS({ facilityApplicantName: v })}
                errors={errors}
                required
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-fac-name"
                label="Name of Facility"
                value={s.facilityName}
                onChange={(v) => patchS({ facilityName: v })}
                errors={errors}
                required
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-fac-admitted"
                label="Date Admitted"
                type="date"
                value={s.facilityDateAdmitted}
                onChange={(v) => patchS({ facilityDateAdmitted: v })}
                errors={errors}
                required
                className="sm:col-span-2"
              />
              <TextField
                id="suppA-fac-phone"
                label="Telephone Number"
                type="tel"
                value={s.facilityPhone}
                onChange={(v) => patchS({ facilityPhone: v })}
                className="sm:col-span-2"
              />
              <TextField
                id="suppA-fac-street"
                label="Street Address"
                value={s.facilityStreet}
                onChange={(v) => patchS({ facilityStreet: v })}
                className="sm:col-span-6"
              />
              <TextField
                id="suppA-fac-city"
                label="City"
                value={s.facilityCity}
                onChange={(v) => patchS({ facilityCity: v })}
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-fac-state"
                label="State"
                value={s.facilityState}
                onChange={(v) => patchS({ facilityState: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-fac-zip"
                label="Zip Code"
                value={s.facilityZip}
                onChange={(v) => patchS({ facilityZip: v })}
                className="sm:col-span-2"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-6">
              <TextField
                id="suppA-prev-addr"
                label="Applicant’s Previous Address"
                value={s.previousAddress}
                onChange={(v) => patchS({ previousAddress: v })}
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-prev-city"
                label="City"
                value={s.previousCity}
                onChange={(v) => patchS({ previousCity: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-prev-state"
                label="State"
                value={s.previousState}
                onChange={(v) => patchS({ previousState: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-prev-zip"
                label="Zip Code"
                value={s.previousZip}
                onChange={(v) => patchS({ previousZip: v })}
                className="sm:col-span-1"
              />
              <p className="text-sm text-slate-600 sm:col-span-6">
                If the above previous address was also a facility or adult home, list the address prior to admission below.
              </p>
              <TextField
                id="suppA-prev2-addr"
                label="Applicant’s Second Previous Address"
                value={s.secondPreviousAddress}
                onChange={(v) => patchS({ secondPreviousAddress: v })}
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-prev2-city"
                label="City"
                value={s.secondPreviousCity}
                onChange={(v) => patchS({ secondPreviousCity: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-prev2-state"
                label="State"
                value={s.secondPreviousState}
                onChange={(v) => patchS({ secondPreviousState: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-prev2-zip"
                label="Zip Code"
                value={s.secondPreviousZip}
                onChange={(v) => patchS({ secondPreviousZip: v })}
                className="sm:col-span-1"
              />
            </div>
          </div>
        )}
      </div>

      {/* A.2 Applicant's Spouse */}
      <div className="space-y-3 border-t border-slate-300 pt-6">
        <YesNoField
          id="suppA-hasSpouse"
          legend="2. Applicant’s Spouse: (if not listed above) — Does the applicant have a spouse (living or deceased) not listed in Section A.1?"
          value={s.hasSpouseNotListedAbove}
          onChange={(v) => patchS({ hasSpouseNotListedAbove: v })}
        />

        {s.hasSpouseNotListedAbove === 'yes' && (
          <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id="suppA-spouse-last"
                label="Legal Last Name"
                value={s.spouseLastName}
                onChange={(v) => patchS({ spouseLastName: v })}
                errors={errors}
                required
                className="sm:col-span-2"
              />
              <TextField
                id="suppA-spouse-first"
                label="Legal First Name"
                value={s.spouseFirstName}
                onChange={(v) => patchS({ spouseFirstName: v })}
                errors={errors}
                required
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-spouse-mi"
                label="MI"
                maxLength={2}
                value={s.spouseMiddleInitial}
                onChange={(v) => patchS({ spouseMiddleInitial: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-spouse-maiden"
                label="Maiden Name or Other Name Known By:"
                value={s.spouseMaidenOrOtherName}
                onChange={(v) => patchS({ spouseMaidenOrOtherName: v })}
                className="sm:col-span-2"
              />
              <TextField
                id="suppA-spouse-ssn"
                label="Social Security Number"
                value={s.spouseSsn}
                onChange={(v) => patchS({ spouseSsn: v })}
                className="sm:col-span-2"
              />
              <TextField
                id="suppA-spouse-dob"
                label="Date of Birth"
                type="date"
                value={s.spouseDob}
                onChange={(v) => patchS({ spouseDob: v })}
                className="sm:col-span-2"
              />
              <TextField
                id="suppA-spouse-street"
                label="Street Address (if in a facility, list spouse’s address prior to being admitted to facility)"
                value={s.spouseStreet}
                onChange={(v) => patchS({ spouseStreet: v })}
                className="sm:col-span-6"
              />
              <TextField
                id="suppA-spouse-city"
                label="City"
                value={s.spouseCity}
                onChange={(v) => patchS({ spouseCity: v })}
                className="sm:col-span-3"
              />
              <TextField
                id="suppA-spouse-state"
                label="State"
                value={s.spouseState}
                onChange={(v) => patchS({ spouseState: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="suppA-spouse-zip"
                label="Zip Code"
                value={s.spouseZip}
                onChange={(v) => patchS({ spouseZip: v })}
                className="sm:col-span-2"
              />
            </div>

            <YesNoField
              id="suppA-spouse-inFac"
              legend="Is the applicant’s spouse living in a long-term care facility/nursing home?"
              value={s.spouseInFacility}
              onChange={(v) => patchS({ spouseInFacility: v })}
            />
            {s.spouseInFacility === 'yes' && (
              <div className="grid grid-cols-1 gap-4 rounded border border-slate-200 bg-white p-3 sm:grid-cols-6">
                <TextField
                  id="suppA-spouse-facName"
                  label="Name of Facility"
                  value={s.spouseFacilityName}
                  onChange={(v) => patchS({ spouseFacilityName: v })}
                  className="sm:col-span-3"
                />
                <TextField
                  id="suppA-spouse-facDate"
                  label="Date Admitted"
                  type="date"
                  value={s.spouseFacilityDateAdmitted}
                  onChange={(v) => patchS({ spouseFacilityDateAdmitted: v })}
                  className="sm:col-span-1"
                />
                <TextField
                  id="suppA-spouse-facPhone"
                  label="Telephone Number"
                  type="tel"
                  value={s.spouseFacilityPhone}
                  onChange={(v) => patchS({ spouseFacilityPhone: v })}
                  className="sm:col-span-2"
                />
                <TextField
                  id="suppA-spouse-facStreet"
                  label="Street Address"
                  value={s.spouseFacilityStreet}
                  onChange={(v) => patchS({ spouseFacilityStreet: v })}
                  className="sm:col-span-3"
                />
                <TextField
                  id="suppA-spouse-facCity"
                  label="City"
                  value={s.spouseFacilityCity}
                  onChange={(v) => patchS({ spouseFacilityCity: v })}
                  className="sm:col-span-1"
                />
                <TextField
                  id="suppA-spouse-facState"
                  label="State"
                  value={s.spouseFacilityState}
                  onChange={(v) => patchS({ spouseFacilityState: v })}
                  className="sm:col-span-1"
                />
                <TextField
                  id="suppA-spouse-facZip"
                  label="Zip Code"
                  value={s.spouseFacilityZip}
                  onChange={(v) => patchS({ spouseFacilityZip: v })}
                  className="sm:col-span-1"
                />
              </div>
            )}

            <YesNoField
              id="suppA-spouse-deceased"
              legend="Is the applicant’s spouse deceased?"
              value={s.spouseDeceased}
              onChange={(v) => patchS({ spouseDeceased: v })}
            />
            {s.spouseDeceased === 'yes' && (
              <TextField
                id="suppA-spouse-dod"
                label="If yes, what is the date of death?"
                type="date"
                value={s.spouseDateOfDeath}
                onChange={(v) => patchS({ spouseDateOfDeath: v })}
                errors={errors}
                required
                className="max-w-xs"
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Screen 2: Section B (p. 3) ---------- */

export function StepSuppCareServices({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)

  const options: { value: CareServiceType; heading: string; body: React.ReactNode }[] = [
    {
      value: 'general_medicaid',
      heading:
        'You are applying for Medicaid coverage but not coverage of community-based long-term care services.',
      body: (
        <>
          <p>
            You may attest to the amount of your resources. You are not required to submit documentation of your resources at this time. If a computer match shows something different than what you reported, you may be asked to submit proof at a later date.
          </p>
          <p className="mt-1 text-slate-600">
            This coverage does not include nursing home care, home care or any of the community-based long-term care services listed below.*
          </p>
        </>
      ),
    },
    {
      value: 'community_ltc',
      heading: 'You are applying for coverage of community-based long-term care services.',
      body: (
        <>
          <p>
            Documentation of the current amount of your resources is required. However, you only need to submit documentation for certain resources at this time. See “Documentation Requirements” below for a list of these resources.
          </p>
          <p className="mt-2 font-semibold">This coverage includes the following services:*</p>
          <ul className="mt-1 grid list-disc grid-cols-1 gap-x-6 gap-y-0.5 pl-5 text-sm sm:grid-cols-2">
            <li>Adult day health care</li>
            <li>Certified Home Health Agency services</li>
            <li>Limited licensed home care</li>
            <li>Residential treatment facility care</li>
            <li>Private duty nursing</li>
            <li>Personal emergency response services</li>
            <li>Hospice in the community</li>
            <li>Personal care services</li>
            <li>Hospice residence program</li>
            <li>Managed long-term care in the community</li>
            <li>Assisted living program</li>
            <li>Waiver and other services provided through a home and community-based waiver program</li>
            <li>Consumer directed personal assistance program</li>
          </ul>
          <p className="mt-1.5 text-xs text-slate-600">
            Note: Some examples of home and community-based programs that provide waiver and other services are Traumatic Brain Injury Program and Nursing Home Transition and Diversion Program.
          </p>
        </>
      ),
    },
    {
      value: 'nursing_home',
      heading: 'You are institutionalized and applying for coverage of nursing home care.',
      body: (
        <>
          <p>
            Documentation of your resources for the past 60 months is required. However, you only need to submit documentation for certain resources at this time. See “Documentation Requirements” below for a list of these resources.
          </p>
          <p className="mt-1.5 text-sm font-semibold text-gov-800">
            Selecting this option adds Supplement A Sections F (Asset Transfers &amp; Facility Deposits) and G (Tax Returns) and enables 60-month closed account fields in Section C.
          </p>
        </>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <fieldset id="suppB-careType" tabIndex={-1} className="space-y-4 outline-none">
        <legend className="w-full border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          B. What Care and Services are you Applying for? (check the box that applies)
          <span className="ml-1 text-red-700" aria-hidden="true">*</span>
        </legend>
        <FieldError fieldId="suppB-careType" errors={errors} />

        <div className="space-y-3">
          {options.map((opt) => {
            const checked = s.careServiceType === opt.value
            return (
              <label
                key={opt.value}
                className={`block cursor-pointer rounded-lg border p-4 transition ${
                  checked
                    ? 'border-gov-600 bg-gov-50 ring-2 ring-gov-600/20'
                    : 'border-slate-300 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="suppB-care"
                    checked={checked}
                    onChange={() => patchS({ careServiceType: opt.value })}
                    className="mt-1 h-4 w-4 flex-none accent-gov-600"
                  />
                  <div className="text-[15px]">
                    <p className="font-bold text-gov-800">{opt.heading}</p>
                    <div className="mt-1 text-slate-700">{opt.body}</div>
                  </div>
                </div>
              </label>
            )
          })}
        </div>
      </fieldset>

      <p className="text-sm text-slate-600">
        *You may be eligible for short-term rehabilitation services. Short-term rehabilitation services include one commencement/admission in a 12-month period of up to 29 consecutive days of nursing home care and/or certified home health care.
      </p>

      <SectionCallout tone="info" title="DOCUMENTATION REQUIREMENTS">
        <p>
          If you are requesting coverage for community-based long-term care services or nursing home care, provide documentation for the time period indicated above for all of the following resources, if applicable:
        </p>
        <ul className="mt-1 list-disc pl-5 text-sm">
          <li>Life insurance policy</li>
          <li>Securities, stocks, bonds, and mutual funds</li>
          <li>Annuities</li>
          <li>Burial agreement or fund</li>
          <li>Trust document and accounts</li>
        </ul>
        <p className="mt-2 text-sm">
          You do not need to send proof of any other resources at this time. This is because other resources may be verified through computer matches. If the resources you report do not match our records or cannot be verified through our records, we may ask you to submit proof of those other resources at a later date.
        </p>
      </SectionCallout>
    </div>
  )
}

/* ---------- Screen 3: Section C.1–2 (p. 4) ---------- */

export function StepSuppBankRetirement({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)
  const flags = computeRouteFlags(state)
  const showClosed = flags.needsNursingHomeSections

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="C. Resources/Assets — INSTRUCTIONS FOR SECTIONS 1 THROUGH 8">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>List all resources currently owned by you and/or your spouse/parent(s), including custodial accounts.</li>
          <li>Check the “NONE” box if you and/or your spouse/parent(s) do not own any of those resources.</li>
          <li>
            If applying for coverage of nursing home care, also list any accounts CLOSED in the past 60 months; include the balance at closing and provide an explanation of where the balance was transferred to or how it was spent. On a separate sheet of paper (or in the explanation field below), provide an explanation of each transaction of $2,000 or more.
          </li>
        </ul>
        <p className="text-xs text-slate-600">
          Note: Medicaid retains the right to review all transactions made during the transfer look-back period.
        </p>
      </SectionCallout>

      {/* C.1 Checking/Savings/CDs */}
      <fieldset id="suppC1" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          1. Checking/Savings/Credit Union Accounts/Certificates of Deposits (CDs):
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noBankAccounts}
          onChange={(checked) => patchS({ noBankAccounts: checked, bankAccounts: checked ? [] : s.bankAccounts })}
        />
        <FieldError fieldId="suppC1" errors={errors} />

        {!s.noBankAccounts && (
          <div className="space-y-3">
            {s.bankAccounts.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Account {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => patchS({ bankAccounts: s.bankAccounts.filter((r) => r.id !== row.id) })}
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <TextField
                    id={`bank-${row.id}-name`}
                    label="Bank Name"
                    value={row.bankName}
                    onChange={(v) =>
                      patchS({
                        bankAccounts: s.bankAccounts.map((r) =>
                          r.id === row.id ? { ...r, bankName: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`bank-${row.id}-num`}
                    label="Account Number"
                    value={row.accountNumber}
                    onChange={(v) =>
                      patchS({
                        bankAccounts: s.bankAccounts.map((r) =>
                          r.id === row.id ? { ...r, accountNumber: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-1"
                  />
                  <TextField
                    id={`bank-${row.id}-owners`}
                    label="Name of Owner(s)"
                    value={row.owners}
                    onChange={(v) =>
                      patchS({
                        bankAccounts: s.bankAccounts.map((r) =>
                          r.id === row.id ? { ...r, owners: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`bank-${row.id}-bal`}
                    label="Current Account Balance $"
                    value={row.currentBalance}
                    onChange={(v) =>
                      patchS({
                        bankAccounts: s.bankAccounts.map((r) =>
                          r.id === row.id ? { ...r, currentBalance: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-1"
                  />
                  {showClosed && (
                    <>
                      <TextField
                        id={`bank-${row.id}-closedDate`}
                        label="Closed Accounts — Date Closed (past 60 mos)"
                        type="date"
                        value={row.dateClosed}
                        onChange={(v) =>
                          patchS({
                            bankAccounts: s.bankAccounts.map((r) =>
                              r.id === row.id ? { ...r, dateClosed: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-3"
                      />
                      <TextField
                        id={`bank-${row.id}-closedBal`}
                        label="Balance at Closing $"
                        value={row.balanceAtClosing}
                        onChange={(v) =>
                          patchS({
                            bankAccounts: s.bankAccounts.map((r) =>
                              r.id === row.id ? { ...r, balanceAtClosing: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-3"
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noBankAccounts: false,
                  bankAccounts: [
                    ...s.bankAccounts,
                    {
                      id: nextRowId('bank'),
                      bankName: '',
                      accountNumber: '',
                      owners: '',
                      currentBalance: '',
                      dateClosed: '',
                      balanceAtClosing: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add bank / credit union / CD account
            </button>
          </div>
        )}
      </fieldset>

      {/* C.2 Retirement Accounts */}
      <fieldset id="suppC2" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          2. Retirement Accounts (Deferred Compensation, IRA and/or Keogh):
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noRetirementAccounts}
          onChange={(checked) =>
            patchS({
              noRetirementAccounts: checked,
              retirementAccounts: checked ? [] : s.retirementAccounts,
            })
          }
        />
        <FieldError fieldId="suppC2" errors={errors} />

        {!s.noRetirementAccounts && (
          <div className="space-y-3">
            {s.retirementAccounts.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Retirement Account {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchS({
                        retirementAccounts: s.retirementAccounts.filter((r) => r.id !== row.id),
                      })
                    }
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <TextField
                    id={`ret-${row.id}-inst`}
                    label="Institution Name"
                    value={row.institutionName}
                    onChange={(v) =>
                      patchS({
                        retirementAccounts: s.retirementAccounts.map((r) =>
                          r.id === row.id ? { ...r, institutionName: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`ret-${row.id}-num`}
                    label="Account Number"
                    value={row.accountNumber}
                    onChange={(v) =>
                      patchS({
                        retirementAccounts: s.retirementAccounts.map((r) =>
                          r.id === row.id ? { ...r, accountNumber: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-1"
                  />
                  <TextField
                    id={`ret-${row.id}-owners`}
                    label="Name of Owner(s)"
                    value={row.owners}
                    onChange={(v) =>
                      patchS({
                        retirementAccounts: s.retirementAccounts.map((r) =>
                          r.id === row.id ? { ...r, owners: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`ret-${row.id}-bal`}
                    label="Current Account Balance $"
                    value={row.currentBalance}
                    onChange={(v) =>
                      patchS({
                        retirementAccounts: s.retirementAccounts.map((r) =>
                          r.id === row.id ? { ...r, currentBalance: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-1"
                  />
                  <SelectField
                    id={`ret-${row.id}-payout`}
                    label="Pay Out (Yes / No)"
                    value={row.inPayOut}
                    onChange={(v) =>
                      patchS({
                        retirementAccounts: s.retirementAccounts.map((r) =>
                          r.id === row.id ? { ...r, inPayOut: v as YesNo } : r,
                        ),
                      })
                    }
                    options={[
                      { value: '', label: 'Select…' },
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                    ]}
                    className="sm:col-span-2"
                  />
                  {showClosed && (
                    <>
                      <TextField
                        id={`ret-${row.id}-closedDate`}
                        label="Closed Accounts — Date Closed"
                        type="date"
                        value={row.dateClosed}
                        onChange={(v) =>
                          patchS({
                            retirementAccounts: s.retirementAccounts.map((r) =>
                              r.id === row.id ? { ...r, dateClosed: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-2"
                      />
                      <TextField
                        id={`ret-${row.id}-closedBal`}
                        label="Balance at Closing $"
                        value={row.balanceAtClosing}
                        onChange={(v) =>
                          patchS({
                            retirementAccounts: s.retirementAccounts.map((r) =>
                              r.id === row.id ? { ...r, balanceAtClosing: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-2"
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noRetirementAccounts: false,
                  retirementAccounts: [
                    ...s.retirementAccounts,
                    {
                      id: nextRowId('ret'),
                      institutionName: '',
                      accountNumber: '',
                      owners: '',
                      inPayOut: '',
                      currentBalance: '',
                      dateClosed: '',
                      balanceAtClosing: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add retirement account
            </button>
          </div>
        )}
      </fieldset>

      {showClosed && (
        <div className="space-y-4 rounded-lg border border-amber-300 bg-amber-50/50 p-4">
          <p className="font-bold text-gov-800">
            Nursing Home Coverage — 60-Month Look-Back Account &amp; Transaction Explanations
          </p>
          <div>
            <label htmlFor="suppC-closedExplain" className="block text-[15px] font-semibold">
              For any account closed in the past 60 months, provide an explanation of where the balance was transferred to or how it was spent:
            </label>
            <textarea
              id="suppC-closedExplain"
              rows={3}
              value={s.closedAccountExplanation}
              onChange={(e) => patchS({ closedAccountExplanation: e.target.value })}
              className="mt-1 w-full rounded border border-slate-500 bg-white px-3 py-2 text-[16px] outline-none focus:border-gov-600 focus:ring-4 focus:ring-gov-100"
            />
          </div>
          <div>
            <label htmlFor="suppC-tx2000" className="block text-[15px] font-semibold">
              Provide an explanation of each transaction of $2,000 or more during the past 60 months:
            </label>
            <textarea
              id="suppC-tx2000"
              rows={3}
              value={s.transactionsOver2000Explanation}
              onChange={(e) => patchS({ transactionsOver2000Explanation: e.target.value })}
              className="mt-1 w-full rounded border border-slate-500 bg-white px-3 py-2 text-[16px] outline-none focus:border-gov-600 focus:ring-4 focus:ring-gov-100"
            />
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- Screen 4: Section C.3–4 (pp. 4–5) ---------- */

export function StepSuppInvestmentsInsurance({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)
  const flags = computeRouteFlags(state)
  const showClosed = flags.needsNursingHomeSections

  return (
    <div className="space-y-6">
      {/* C.3 Annuities, Stocks, Bonds, Mutual Funds */}
      <fieldset id="suppC3" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          3. Annuities, Stocks, Bonds, Mutual Funds:
          {(s.careServiceType === 'community_ltc' || s.careServiceType === 'nursing_home') && (
            <SendProofTag detail="Statements required for community-based LTC or nursing home coverage" />
          )}
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noInvestments}
          onChange={(checked) => patchS({ noInvestments: checked, investments: checked ? [] : s.investments })}
        />
        <FieldError fieldId="suppC3" errors={errors} />

        {!s.noInvestments && (
          <div className="space-y-3">
            {s.investments.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Investment / Annuity {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => patchS({ investments: s.investments.filter((r) => r.id !== row.id) })}
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <TextField
                    id={`inv-${row.id}-inst`}
                    label="Institution / Company Name"
                    value={row.institutionName}
                    onChange={(v) =>
                      patchS({
                        investments: s.investments.map((r) =>
                          r.id === row.id ? { ...r, institutionName: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`inv-${row.id}-num`}
                    label="Account Number"
                    value={row.accountNumber}
                    onChange={(v) =>
                      patchS({
                        investments: s.investments.map((r) =>
                          r.id === row.id ? { ...r, accountNumber: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-1"
                  />
                  <TextField
                    id={`inv-${row.id}-owners`}
                    label="Name of Owner(s)"
                    value={row.owners}
                    onChange={(v) =>
                      patchS({
                        investments: s.investments.map((r) =>
                          r.id === row.id ? { ...r, owners: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-3"
                  />
                  <TextField
                    id={`inv-${row.id}-date`}
                    label="Date Purchased"
                    type="date"
                    value={row.datePurchased}
                    onChange={(v) =>
                      patchS({
                        investments: s.investments.map((r) =>
                          r.id === row.id ? { ...r, datePurchased: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`inv-${row.id}-val`}
                    label="Current Value $"
                    value={row.currentValue}
                    onChange={(v) =>
                      patchS({
                        investments: s.investments.map((r) =>
                          r.id === row.id ? { ...r, currentValue: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  {showClosed && (
                    <>
                      <TextField
                        id={`inv-${row.id}-closed`}
                        label="Closed Accounts — Date Closed or Sold"
                        type="date"
                        value={row.dateClosedOrSold}
                        onChange={(v) =>
                          patchS({
                            investments: s.investments.map((r) =>
                              r.id === row.id ? { ...r, dateClosedOrSold: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-2"
                      />
                      <TextField
                        id={`inv-${row.id}-closedVal`}
                        label="Value at Closing $"
                        value={row.valueAtClosing}
                        onChange={(v) =>
                          patchS({
                            investments: s.investments.map((r) =>
                              r.id === row.id ? { ...r, valueAtClosing: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-2"
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noInvestments: false,
                  investments: [
                    ...s.investments,
                    {
                      id: nextRowId('inv'),
                      institutionName: '',
                      accountNumber: '',
                      owners: '',
                      datePurchased: '',
                      currentValue: '',
                      dateClosedOrSold: '',
                      valueAtClosing: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add annuity, stock, bond, or mutual fund
            </button>
          </div>
        )}
      </fieldset>

      {/* C.4 Life Insurance Policies */}
      <fieldset id="suppC4" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          4. Life Insurance Policies:
          {(s.careServiceType === 'community_ltc' || s.careServiceType === 'nursing_home') && (
            <SendProofTag detail="Policy copies required for community-based LTC or nursing home coverage" />
          )}
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noLifeInsurance}
          onChange={(checked) =>
            patchS({ noLifeInsurance: checked, lifeInsurance: checked ? [] : s.lifeInsurance })
          }
        />
        <FieldError fieldId="suppC4" errors={errors} />

        {!s.noLifeInsurance && (
          <div className="space-y-3">
            {s.lifeInsurance.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Life Insurance Policy {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchS({ lifeInsurance: s.lifeInsurance.filter((r) => r.id !== row.id) })
                    }
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <TextField
                    id={`life-${row.id}-co`}
                    label="Insurance Company"
                    value={row.companyName}
                    onChange={(v) =>
                      patchS({
                        lifeInsurance: s.lifeInsurance.map((r) =>
                          r.id === row.id ? { ...r, companyName: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`life-${row.id}-num`}
                    label="Policy Number"
                    value={row.policyNumber}
                    onChange={(v) =>
                      patchS({
                        lifeInsurance: s.lifeInsurance.map((r) =>
                          r.id === row.id ? { ...r, policyNumber: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`life-${row.id}-owners`}
                    label="Name of Owner(s)"
                    value={row.owners}
                    onChange={(v) =>
                      patchS({
                        lifeInsurance: s.lifeInsurance.map((r) =>
                          r.id === row.id ? { ...r, owners: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`life-${row.id}-cash`}
                    label="Current Cash Value $"
                    value={row.cashValue}
                    onChange={(v) =>
                      patchS({
                        lifeInsurance: s.lifeInsurance.map((r) =>
                          r.id === row.id ? { ...r, cashValue: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-3"
                  />
                  <TextField
                    id={`life-${row.id}-face`}
                    label="Current Face Value $"
                    value={row.faceValue}
                    onChange={(v) =>
                      patchS({
                        lifeInsurance: s.lifeInsurance.map((r) =>
                          r.id === row.id ? { ...r, faceValue: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-3"
                  />
                  {showClosed && (
                    <>
                      <TextField
                        id={`life-${row.id}-cancelDate`}
                        label="Cancelled Policies — Date Cancelled"
                        type="date"
                        value={row.dateCancelled}
                        onChange={(v) =>
                          patchS({
                            lifeInsurance: s.lifeInsurance.map((r) =>
                              r.id === row.id ? { ...r, dateCancelled: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-3"
                      />
                      <TextField
                        id={`life-${row.id}-cashOut`}
                        label="Cash Out Value $"
                        value={row.cashOutValue}
                        onChange={(v) =>
                          patchS({
                            lifeInsurance: s.lifeInsurance.map((r) =>
                              r.id === row.id ? { ...r, cashOutValue: v } : r,
                            ),
                          })
                        }
                        className="sm:col-span-3"
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noLifeInsurance: false,
                  lifeInsurance: [
                    ...s.lifeInsurance,
                    {
                      id: nextRowId('life'),
                      companyName: '',
                      policyNumber: '',
                      owners: '',
                      cashValue: '',
                      faceValue: '',
                      dateCancelled: '',
                      cashOutValue: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add life insurance policy
            </button>
          </div>
        )}
      </fieldset>
    </div>
  )
}

/* ---------- Screen 5: Section C.5–8 (pp. 5–6) ---------- */

export function StepSuppBurialTrustsVehicles({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)

  return (
    <div className="space-y-6">
      {/* C.5 Burial Assets */}
      <fieldset id="suppC5" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          5. Burial Assets/Burial Contracts: (Include copies):
          <SendProofTag />
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noBurialAssets}
          onChange={(checked) => patchS({ noBurialAssets: checked })}
        />
        <FieldError fieldId="suppC5" errors={errors} />

        {!s.noBurialAssets && (
          <div className="space-y-4">
            <YesNoField
              id="suppC5-a"
              legend="a. Do you and/or your spouse have a pre-paid funeral agreement for you or anyone else in your family?"
              value={s.hasPrePaidFuneral}
              onChange={(v) => patchS({ hasPrePaidFuneral: v })}
            />
            <YesNoField
              id="suppC5-b"
              legend="b. Do you and/or your spouse have a burial space or plot for you or anyone else in your family?"
              value={s.hasBurialPlot}
              onChange={(v) => patchS({ hasBurialPlot: v })}
            />
            <YesNoField
              id="suppC5-c"
              legend="c. Do you and/or your spouse have money in a bank account set aside for a burial fund?"
              value={s.hasBurialBankFund}
              onChange={(v) => patchS({ hasBurialBankFund: v })}
            />
            {s.hasBurialBankFund === 'yes' && (
              <div className="space-y-3 rounded border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold">
                  If yes, in what account(s) is your and/or your spouse’s burial fund?
                </p>
                {s.burialBankAccounts.map((row) => (
                  <div key={row.id} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                    <TextField
                      id={`bb-${row.id}-bank`}
                      label="Bank Name and Account Number"
                      value={row.bankAndAccount}
                      onChange={(v) =>
                        patchS({
                          burialBankAccounts: s.burialBankAccounts.map((r) =>
                            r.id === row.id ? { ...r, bankAndAccount: v } : r,
                          ),
                        })
                      }
                      className="sm:col-span-3"
                    />
                    <TextField
                      id={`bb-${row.id}-owner`}
                      label="Name of Owner(s)"
                      value={row.owners}
                      onChange={(v) =>
                        patchS({
                          burialBankAccounts: s.burialBankAccounts.map((r) =>
                            r.id === row.id ? { ...r, owners: v } : r,
                          ),
                        })
                      }
                      className="sm:col-span-2"
                    />
                    <TextField
                      id={`bb-${row.id}-val`}
                      label="Value $"
                      value={row.value}
                      onChange={(v) =>
                        patchS({
                          burialBankAccounts: s.burialBankAccounts.map((r) =>
                            r.id === row.id ? { ...r, value: v } : r,
                          ),
                        })
                      }
                      className="sm:col-span-1"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    patchS({
                      burialBankAccounts: [
                        ...s.burialBankAccounts,
                        { id: nextRowId('bb'), bankAndAccount: '', owners: '', value: '' },
                      ],
                    })
                  }
                  className="rounded border border-gov-600 bg-white px-3 py-1.5 text-sm font-semibold text-gov-600 hover:bg-gov-50"
                >
                  + Add burial bank account
                </button>
              </div>
            )}

            <YesNoField
              id="suppC5-d"
              legend="d. Do you have life insurance to be used as your burial fund?"
              value={s.applicantHasBurialLifeInsurance}
              onChange={(v) => patchS({ applicantHasBurialLifeInsurance: v })}
            />
            {s.applicantHasBurialLifeInsurance === 'yes' && (
              <div className="space-y-3 rounded border border-slate-200 bg-slate-50 p-3">
                <TextField
                  id="suppC5-d-pol"
                  label="If yes, what is your policy number(s)?"
                  value={s.applicantBurialPolicyNumber}
                  onChange={(v) => patchS({ applicantBurialPolicyNumber: v })}
                />
                <YesNoField
                  id="suppC5-d-full"
                  legend="If yes, is the full cash value to be used for your burial expenses?"
                  value={s.applicantBurialFullCashValue}
                  onChange={(v) => patchS({ applicantBurialFullCashValue: v })}
                />
              </div>
            )}

            <YesNoField
              id="suppC5-e"
              legend="e. Does your spouse have life insurance to be used as a burial fund?"
              value={s.spouseHasBurialLifeInsurance}
              onChange={(v) => patchS({ spouseHasBurialLifeInsurance: v })}
            />
            {s.spouseHasBurialLifeInsurance === 'yes' && (
              <div className="space-y-3 rounded border border-slate-200 bg-slate-50 p-3">
                <TextField
                  id="suppC5-e-pol"
                  label="If yes, what is the policy number(s)?"
                  value={s.spouseBurialPolicyNumber}
                  onChange={(v) => patchS({ spouseBurialPolicyNumber: v })}
                />
                <YesNoField
                  id="suppC5-e-full"
                  legend="If yes, is the full cash value to be used for burial expenses?"
                  value={s.spouseBurialFullCashValue}
                  onChange={(v) => patchS({ spouseBurialFullCashValue: v })}
                />
              </div>
            )}
          </div>
        )}
      </fieldset>

      {/* C.6 Trust Accounts */}
      <fieldset id="suppC6" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          6. Trust Accounts: If you and/or your spouse created or are the beneficiary of a trust, submit a copy of the trust, including the current schedule of trust assets.
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noTrusts}
          onChange={(checked) => patchS({ noTrusts: checked, trusts: checked ? [] : s.trusts })}
        />
        <FieldError fieldId="suppC6" errors={errors} />

        {!s.noTrusts && (
          <div className="space-y-3">
            {s.trusts.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Trust {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => patchS({ trusts: s.trusts.filter((r) => r.id !== row.id) })}
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <TextField
                    id={`tr-${row.id}-name`}
                    label="Name of Trust"
                    value={row.trustName}
                    onChange={(v) =>
                      patchS({
                        trusts: s.trusts.map((r) => (r.id === row.id ? { ...r, trustName: v } : r)),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`tr-${row.id}-grantor`}
                    label="Grantor"
                    value={row.grantor}
                    onChange={(v) =>
                      patchS({
                        trusts: s.trusts.map((r) => (r.id === row.id ? { ...r, grantor: v } : r)),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`tr-${row.id}-trustees`}
                    label="Trustee(s)"
                    value={row.trustees}
                    onChange={(v) =>
                      patchS({
                        trusts: s.trusts.map((r) => (r.id === row.id ? { ...r, trustees: v } : r)),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`tr-${row.id}-assets`}
                    label="Assets $"
                    value={row.assets}
                    onChange={(v) =>
                      patchS({
                        trusts: s.trusts.map((r) => (r.id === row.id ? { ...r, assets: v } : r)),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`tr-${row.id}-beneficiary`}
                    label="Beneficiary"
                    value={row.beneficiary}
                    onChange={(v) =>
                      patchS({
                        trusts: s.trusts.map((r) =>
                          r.id === row.id ? { ...r, beneficiary: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`tr-${row.id}-income`}
                    label="Income $"
                    value={row.income}
                    onChange={(v) =>
                      patchS({
                        trusts: s.trusts.map((r) => (r.id === row.id ? { ...r, income: v } : r)),
                      })
                    }
                    className="sm:col-span-2"
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noTrusts: false,
                  trusts: [
                    ...s.trusts,
                    {
                      id: nextRowId('trust'),
                      trustName: '',
                      grantor: '',
                      trustees: '',
                      assets: '',
                      beneficiary: '',
                      income: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add trust account
            </button>
          </div>
        )}
      </fieldset>

      {/* C.7 Vehicles */}
      <fieldset id="suppC7" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">
          7. Vehicle(s): List all cars, trucks and vans. List all recreational vehicles, including campers, snowmobiles, boats and motorcycles.
        </legend>
        <CheckboxField
          label="NONE"
          checked={s.noVehicles}
          onChange={(checked) => patchS({ noVehicles: checked, vehicles: checked ? [] : s.vehicles })}
        />
        <FieldError fieldId="suppC7" errors={errors} />

        {!s.noVehicles && (
          <div className="space-y-3">
            {s.vehicles.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Vehicle {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => patchS({ vehicles: s.vehicles.filter((r) => r.id !== row.id) })}
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <TextField
                    id={`veh-${row.id}-owner`}
                    label="Name of Owner(s)"
                    value={row.owners}
                    onChange={(v) =>
                      patchS({
                        vehicles: s.vehicles.map((r) => (r.id === row.id ? { ...r, owners: v } : r)),
                      })
                    }
                    className="sm:col-span-3"
                  />
                  <TextField
                    id={`veh-${row.id}-ymm`}
                    label="Year / Make / Model"
                    value={row.yearMakeModel}
                    onChange={(v) =>
                      patchS({
                        vehicles: s.vehicles.map((r) =>
                          r.id === row.id ? { ...r, yearMakeModel: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-3"
                  />
                  <TextField
                    id={`veh-${row.id}-fmv`}
                    label="Fair Market Value $"
                    value={row.fairMarketValue}
                    onChange={(v) =>
                      patchS({
                        vehicles: s.vehicles.map((r) =>
                          r.id === row.id ? { ...r, fairMarketValue: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`veh-${row.id}-owed`}
                    label="Amount Owed $"
                    value={row.amountOwed}
                    onChange={(v) =>
                      patchS({
                        vehicles: s.vehicles.map((r) =>
                          r.id === row.id ? { ...r, amountOwed: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <SelectField
                    id={`veh-${row.id}-use`}
                    label="In use?"
                    value={row.inUse}
                    onChange={(v) =>
                      patchS({
                        vehicles: s.vehicles.map((r) =>
                          r.id === row.id ? { ...r, inUse: v as YesNo } : r,
                        ),
                      })
                    }
                    options={[
                      { value: '', label: 'Select…' },
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                    ]}
                    className="sm:col-span-1"
                  />
                  <TextField
                    id={`veh-${row.id}-sold`}
                    label="Date Sold"
                    type="date"
                    value={row.dateSold}
                    onChange={(v) =>
                      patchS({
                        vehicles: s.vehicles.map((r) =>
                          r.id === row.id ? { ...r, dateSold: v } : r,
                        ),
                      })
                    }
                    className="sm:col-span-1"
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noVehicles: false,
                  vehicles: [
                    ...s.vehicles,
                    {
                      id: nextRowId('veh'),
                      owners: '',
                      yearMakeModel: '',
                      fairMarketValue: '',
                      amountOwed: '',
                      inUse: 'yes',
                      dateSold: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add vehicle
            </button>
          </div>
        )}
      </fieldset>

      {/* C.8 Other Resources */}
      <fieldset id="suppC8" tabIndex={-1} className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5">
        <legend className="px-1 text-lg font-bold text-gov-800">8. List Any Other Resources:</legend>
        <CheckboxField
          label="NONE"
          checked={s.noOtherResources}
          onChange={(checked) =>
            patchS({ noOtherResources: checked, otherResources: checked ? [] : s.otherResources })
          }
        />
        <FieldError fieldId="suppC8" errors={errors} />

        {!s.noOtherResources && (
          <div className="space-y-3">
            {s.otherResources.map((row) => (
              <div key={row.id} className="grid grid-cols-1 gap-3 rounded border border-slate-200 bg-slate-50 p-3 sm:grid-cols-6">
                <TextField
                  id={`oth-${row.id}-type`}
                  label="Resource Type"
                  value={row.resourceType}
                  onChange={(v) =>
                    patchS({
                      otherResources: s.otherResources.map((r) =>
                        r.id === row.id ? { ...r, resourceType: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-3"
                />
                <TextField
                  id={`oth-${row.id}-owner`}
                  label="Name of Owner(s)"
                  value={row.owners}
                  onChange={(v) =>
                    patchS({
                      otherResources: s.otherResources.map((r) =>
                        r.id === row.id ? { ...r, owners: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-2"
                />
                <TextField
                  id={`oth-${row.id}-val`}
                  label="Value $"
                  value={row.value}
                  onChange={(v) =>
                    patchS({
                      otherResources: s.otherResources.map((r) =>
                        r.id === row.id ? { ...r, value: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-1"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchS({
                  noOtherResources: false,
                  otherResources: [
                    ...s.otherResources,
                    { id: nextRowId('oth'), resourceType: '', owners: '', value: '' },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add other resource
            </button>
          </div>
        )}
      </fieldset>
    </div>
  )
}

/* ---------- Screen 6: Sections D–E (p. 6) ---------- */

const OTHER_PROPERTY_CATS: { value: PropertyCategory; label: string }[] = [
  { value: 'rental_property', label: 'Rental Property' },
  { value: 'vacation_property', label: 'Vacation Property' },
  { value: 'time_share', label: 'Time Share' },
  { value: 'vacant_land', label: 'Vacant Land' },
  { value: 'other_property_rights', label: 'Other Property Rights (In or outside of the State)' },
]

export function StepSuppHomeProperty({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)
  const flags = computeRouteFlags(state)

  const togglePropCat = (cat: PropertyCategory) => {
    const has = s.otherPropertyCategories.includes(cat)
    patchS({
      otherPropertyCategories: has
        ? s.otherPropertyCategories.filter((c) => c !== cat)
        : [...s.otherPropertyCategories, cat],
    })
  }

  return (
    <div className="space-y-8">
      {/* Section D: Homestead */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">
          D. Homestead
        </legend>

        <YesNoField
          id="suppD-q1"
          legend="1. Do you and/or your spouse own or have a legal interest in your home, including a life estate?"
          value={s.ownsHomeOrLifeEstate}
          onChange={(v) => patchS({ ownsHomeOrLifeEstate: v })}
          errors={errors}
          required
        />

        {s.ownsHomeOrLifeEstate === 'yes' && (
          <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
            <YesNoField
              id="suppD-q2"
              legend="2. If you are in a medical facility and own your home, do you intend to return to your home?"
              value={s.intendsToReturnHome}
              onChange={(v) => patchS({ intendsToReturnHome: v })}
            />

            {s.intendsToReturnHome === 'no' && (
              <div className="space-y-3 rounded border border-slate-200 bg-white p-4">
                <YesNoField
                  id="suppD-living"
                  legend="If no, is anyone living in the home?"
                  value={s.anyoneLivingInHome}
                  onChange={(v) => patchS({ anyoneLivingInHome: v })}
                />
                {s.anyoneLivingInHome === 'yes' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField
                      id="suppD-who"
                      label="Who is living in the home?"
                      value={s.whoLivingInHome}
                      onChange={(v) => patchS({ whoLivingInHome: v })}
                    />
                    <TextField
                      id="suppD-rel"
                      label="How is this person related to you and/or your spouse?"
                      value={s.homeOccupantRelationship}
                      onChange={(v) => patchS({ homeOccupantRelationship: v })}
                    />
                    <div className="sm:col-span-2">
                      <YesNoField
                        id="suppD-childDisabled"
                        legend="If you and/or your spouse’s child (of any age) is living in the home, is the child disabled?"
                        value={s.childInHomeDisabled}
                        onChange={(v) => patchS({ childInHomeDisabled: v })}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <CheckboxField
              label="There is a legal impediment that prevents selling this property (Note: If there is a legal impediment that prevents you from selling this property, the property is not counted in determining Medicaid eligibility. Send proof of legal impediment.)"
              checked={s.hasLegalImpedimentToSell}
              onChange={(checked) => patchS({ hasLegalImpedimentToSell: checked })}
            />

            <TextField
              id="suppD-equity"
              label="3. Equity Value in Home: If you own your home, what is the equity value in your home? $"
              help="Note: Equity value is the fair market value less any outstanding liens, mortgages, etc."
              value={s.homeEquityValue}
              onChange={(v) => patchS({ homeEquityValue: v })}
              errors={errors}
              required
              className="max-w-md"
            />
          </div>
        )}
      </fieldset>

      {/* Section E: Real Property */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-xl font-bold text-gov-800">
          E. Real Property (other than your home)
        </legend>

        <YesNoField
          id="suppE-q1"
          legend="Do you and/or your spouse own or have a legal interest in any other real property?"
          value={s.ownsOtherRealProperty}
          onChange={(v) => patchS({ ownsOtherRealProperty: v })}
          errors={errors}
          required
        />

        {s.ownsOtherRealProperty === 'yes' && (
          <div id="suppE-rows" tabIndex={-1} className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4 outline-none">
            <FieldError fieldId="suppE-rows" errors={errors} />
            <div>
              <p className="mb-2 text-[15px] font-semibold">Check any that apply:</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {OTHER_PROPERTY_CATS.map((cat) => (
                  <CheckboxField
                    key={cat.value}
                    label={cat.label}
                    checked={s.otherPropertyCategories.includes(cat.value)}
                    onChange={() => togglePropCat(cat.value)}
                  />
                ))}
              </div>
            </div>

            {s.otherRealProperties.map((row, idx) => (
              <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gov-800">Other Real Property {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchS({
                        otherRealProperties: s.otherRealProperties.filter((r) => r.id !== row.id),
                      })
                    }
                    className="text-sm font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextField
                    id={`prop-${row.id}-owner`}
                    label="Name and Address of Owner(s)"
                    value={row.ownerNameAndAddress}
                    onChange={(v) =>
                      patchS({
                        otherRealProperties: s.otherRealProperties.map((r) =>
                          r.id === row.id ? { ...r, ownerNameAndAddress: v } : r,
                        ),
                      })
                    }
                  />
                  <TextField
                    id={`prop-${row.id}-addr`}
                    label="Address of Property"
                    value={row.propertyAddress}
                    onChange={(v) =>
                      patchS({
                        otherRealProperties: s.otherRealProperties.map((r) =>
                          r.id === row.id ? { ...r, propertyAddress: v } : r,
                        ),
                      })
                    }
                  />
                  <SelectField
                    id={`prop-${row.id}-type`}
                    label="Type of Ownership (Check one)"
                    value={row.ownershipType}
                    onChange={(v) =>
                      patchS({
                        otherRealProperties: s.otherRealProperties.map((r) =>
                          r.id === row.id ? { ...r, ownershipType: v as OwnershipType } : r,
                        ),
                      })
                    }
                    options={[
                      { value: '', label: 'Select…' },
                      { value: 'individual', label: 'Individual' },
                      { value: 'joint_tenancy', label: 'Joint tenancy' },
                      { value: 'life_estate', label: 'Life estate' },
                    ]}
                  />
                  <TextField
                    id={`prop-${row.id}-equity`}
                    label="Equity value $"
                    value={row.equityValue}
                    onChange={(v) =>
                      patchS({
                        otherRealProperties: s.otherRealProperties.map((r) =>
                          r.id === row.id ? { ...r, equityValue: v } : r,
                        ),
                      })
                    }
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                patchS({
                  otherRealProperties: [
                    ...s.otherRealProperties,
                    {
                      id: nextRowId('prop'),
                      ownerNameAndAddress: '',
                      propertyAddress: '',
                      ownershipType: '',
                      equityValue: '',
                    },
                  ],
                })
              }
              className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add other real property
            </button>
          </div>
        )}
      </fieldset>

      {!flags.needsNursingHomeSections && (
        <SectionCallout tone="stop" title="STOP HERE — Supplement A Sections F–G Not Required">
          <p>
            STOP HERE unless you or anyone in your household is institutionalized and applying for coverage of nursing home care. However, Section I of this document MUST be signed on the final step.
          </p>
        </SectionCallout>
      )}
    </div>
  )
}

/* ---------- Screen 7: Section F (p. 7 — Nursing Home Only) ---------- */

export function StepSuppAssetTransfers({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)

  return (
    <div className="space-y-6">
      <SectionCallout tone="warning" title="F. Asset Transfers (Nursing Home Coverage — 60-Month Look-Back)">
        <p>
          Required because you or someone in your household is institutionalized and applying for coverage of nursing home care.
        </p>
      </SectionCallout>

      <YesNoField
        id="suppF-1a"
        legend="1a. In the last 60 months, did you, your spouse, or someone on your behalf transfer, change ownership in, give away, or sell any assets, including your home or other real property?"
        value={s.transferredAssets60Months}
        onChange={(v) => patchS({ transferredAssets60Months: v })}
        errors={errors}
        required
      />

      <YesNoField
        id="suppF-1b"
        legend="1b. In the last 60 months, have you or your spouse created or transferred any assets into or out of a trust?"
        value={s.trustTransfer60Months}
        onChange={(v) => patchS({ trustTransfer60Months: v })}
        errors={errors}
        required
      />

      {(s.transferredAssets60Months === 'yes' || s.trustTransfer60Months === 'yes') && (
        <div id="suppF-transfers" tabIndex={-1} className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4 outline-none">
          <p className="font-semibold text-gov-800">
            If you answered yes to either of the questions above, explain the transfer(s) below.
          </p>
          <FieldError fieldId="suppF-transfers" errors={errors} />
          {s.assetTransfers.map((row, idx) => (
            <div key={row.id} className="space-y-3 rounded border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gov-800">Transfer {idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    patchS({ assetTransfers: s.assetTransfers.filter((r) => r.id !== row.id) })
                  }
                  className="text-sm font-semibold text-red-700 underline"
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                <TextField
                  id={`trf-${row.id}-desc`}
                  label="Description of Asset (including income)"
                  value={row.assetDescription}
                  onChange={(v) =>
                    patchS({
                      assetTransfers: s.assetTransfers.map((r) =>
                        r.id === row.id ? { ...r, assetDescription: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-3"
                />
                <TextField
                  id={`trf-${row.id}-date`}
                  label="Date of Transfer"
                  type="date"
                  value={row.dateOfTransfer}
                  onChange={(v) =>
                    patchS({
                      assetTransfers: s.assetTransfers.map((r) =>
                        r.id === row.id ? { ...r, dateOfTransfer: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-1"
                />
                <TextField
                  id={`trf-${row.id}-to`}
                  label="Transferred to Whom"
                  value={row.transferredToWhom}
                  onChange={(v) =>
                    patchS({
                      assetTransfers: s.assetTransfers.map((r) =>
                        r.id === row.id ? { ...r, transferredToWhom: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-1"
                />
                <TextField
                  id={`trf-${row.id}-amt`}
                  label="Amount of Transfer $"
                  value={row.amount}
                  onChange={(v) =>
                    patchS({
                      assetTransfers: s.assetTransfers.map((r) =>
                        r.id === row.id ? { ...r, amount: v } : r,
                      ),
                    })
                  }
                  className="sm:col-span-1"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              patchS({
                assetTransfers: [
                  ...s.assetTransfers,
                  {
                    id: nextRowId('trf'),
                    assetDescription: '',
                    dateOfTransfer: '',
                    transferredToWhom: '',
                    amount: '',
                  },
                ],
              })
            }
            className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
          >
            + Add asset transfer
          </button>
        </div>
      )}

      <YesNoField
        id="suppF-1c"
        legend="1c. Are you in the process of selling property?"
        value={s.inProcessOfSellingProperty}
        onChange={(v) => patchS({ inProcessOfSellingProperty: v })}
        errors={errors}
        required
      />

      <div className="space-y-3">
        <YesNoField
          id="suppF-1d"
          legend="1d. In the last 60 months, did you, your spouse or someone on your behalf, change the deed or the ownership of any real property, including creating a life estate?"
          value={s.changedDeedOrLifeEstate60Months}
          onChange={(v) => patchS({ changedDeedOrLifeEstate60Months: v })}
          errors={errors}
          required
        />
        {s.changedDeedOrLifeEstate60Months === 'yes' && (
          <TextField
            id="suppF-1d-when"
            label="If yes, when?"
            value={s.changedDeedWhen}
            onChange={(v) => patchS({ changedDeedWhen: v })}
            errors={errors}
            required
            className="max-w-sm"
          />
        )}
      </div>

      <YesNoField
        id="suppF-1e"
        legend="1e. If you purchased a life estate in another person’s home, did you live in the home for at least one year after you purchased the life estate?"
        value={s.livedInLifeEstateHomeOneYear}
        onChange={(v) => patchS({ livedInLifeEstateHomeOneYear: v })}
      />

      <div className="space-y-3">
        <YesNoField
          id="suppF-1f"
          legend="1f. In the last 60 months, did you, your spouse, or someone on your behalf purchase a mortgage, loan, or promissory note?"
          value={s.purchasedMortgageOrNote60Months}
          onChange={(v) => patchS({ purchasedMortgageOrNote60Months: v })}
          errors={errors}
          required
        />
        {s.purchasedMortgageOrNote60Months === 'yes' && (
          <TextField
            id="suppF-1f-when"
            label="If yes, when?"
            value={s.purchasedMortgageWhen}
            onChange={(v) => patchS({ purchasedMortgageWhen: v })}
            errors={errors}
            required
            className="max-w-sm"
          />
        )}
      </div>

      <div className="space-y-3">
        <YesNoField
          id="suppF-1g"
          legend="1g. In the last 60 months, did you, your spouse, or someone on your behalf purchase or change an annuity?"
          value={s.purchasedOrChangedAnnuity60Months}
          onChange={(v) => patchS({ purchasedOrChangedAnnuity60Months: v })}
          errors={errors}
          required
        />
        {s.purchasedOrChangedAnnuity60Months === 'yes' && (
          <TextField
            id="suppF-1g-when"
            label="If yes, when?"
            value={s.purchasedAnnuityWhen}
            onChange={(v) => patchS({ purchasedAnnuityWhen: v })}
            errors={errors}
            required
            className="max-w-sm"
          />
        )}
      </div>

      <YesNoField
        id="suppF-2"
        legend="2. Have you, your spouse, or someone acting on your behalf given a deposit to any health care or residential facility, such as a nursing home, assisted living facility, continuing care retirement community or life care community?"
        help="If yes, send copy of agreement."
        proofTag={s.gaveFacilityDeposit === 'yes'}
        value={s.gaveFacilityDeposit}
        onChange={(v) => patchS({ gaveFacilityDeposit: v })}
        errors={errors}
        required
      />
    </div>
  )
}

/* ---------- Screen 8: Section G (p. 7 — Nursing Home Only) ---------- */

export function StepSuppTaxReturns({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: SetState
  errors: StepValidationError[]
}) {
  const s = state.supplementA
  const patchS = useSuppPatch(setState)

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="G. Tax Returns (Nursing Home Coverage)">
        <p>
          Complete this section if you or anyone in your household is institutionalized and applying for coverage of nursing home care.
        </p>
      </SectionCallout>

      <YesNoField
        id="suppG-tax"
        legend="Did you and/or your spouse file U.S. income tax returns in the last four years?"
        help="If yes, send complete copies of these returns including all schedules and attachments."
        proofTag={s.filedUsTaxReturnsLast4Years === 'yes'}
        value={s.filedUsTaxReturnsLast4Years}
        onChange={(v) => patchS({ filedUsTaxReturnsLast4Years: v })}
        errors={errors}
        required
      />
    </div>
  )
}
