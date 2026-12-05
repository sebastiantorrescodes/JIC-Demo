import { createEmptyMember } from '../types.ts'
import type {
  AlternativeNoticeFormat,
  CitizenshipStatus,
  GenderIdentityOption,
  HouseholdMember,
  MedicaidFormState,
  PhoneType,
  PublicCoverageType,
  RaceCode,
  SexOption,
  SlateMeta,
  StepValidationError,
} from '../types.ts'
import {
  CheckboxField,
  FieldError,
  SectionCallout,
  SelectField,
  SendProofTag,
  TextField,
  VerifiedBadge,
  YesNoField,
} from '../uiPrimitives.tsx'

const PHONE_TYPES: { value: PhoneType; label: string }[] = [
  { value: 'home', label: 'Home' },
  { value: 'cell', label: 'Cell' },
  { value: 'work', label: 'Work' },
  { value: 'other', label: 'Other' },
]

export function StepAboutYou({
  state,
  setState,
  slateMeta,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  slateMeta: SlateMeta
  errors: StepValidationError[]
}) {
  const a = state.sectionA
  const identityLocked = Boolean(slateMeta.identity)
  const residencyLocked = Boolean(slateMeta.residency)

  const patchA = (patch: Partial<typeof a>) =>
    setState((prev) => {
      const nextA = { ...prev.sectionA, ...patch }
      const fullName = [nextA.firstName, nextA.middleInitial, nextA.lastName].filter(Boolean).join(' ')
      const members = prev.householdMembers.map((m, idx) =>
        idx === 0 && !identityLocked && (!m.fullLegalName || m.fullLegalName === [prev.sectionA.firstName, prev.sectionA.middleInitial, prev.sectionA.lastName].filter(Boolean).join(' '))
          ? { ...m, fullLegalName: fullName }
          : m,
      )
      return { ...prev, sectionA: nextA, householdMembers: members }
    })

  const patchContact = (patch: Partial<typeof a.contactPerson>) =>
    patchA({ contactPerson: { ...a.contactPerson, ...patch } })

  return (
    <div className="space-y-8">
      <SectionCallout tone="info" title="SECTION A — Applicant’s Information">
        <p>Please tell us who you are and how to contact you.</p>
        <p className="text-sm text-slate-600">
          State of Columbia simulated benefits portal using DOH-4220 (1/23) application questions. All information you provide remains confidential.
        </p>
      </SectionCallout>

      {/* Legal Name */}
      <fieldset className="space-y-4">
        <legend className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          <span>Applicant’s Legal Name</span>
          {slateMeta.identity && <VerifiedBadge by={slateMeta.identity.by} />}
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          <TextField
            id="secA-firstName"
            label="Legal First Name"
            value={a.firstName}
            onChange={(v) => patchA({ firstName: v })}
            errors={errors}
            locked={identityLocked}
            required
            className="sm:col-span-3"
          />
          <TextField
            id="secA-middleInitial"
            label="Middle Initial"
            value={a.middleInitial}
            onChange={(v) => patchA({ middleInitial: v })}
            locked={identityLocked}
            maxLength={2}
            className="sm:col-span-1"
          />
          <TextField
            id="secA-lastName"
            label="Legal Last Name"
            value={a.lastName}
            onChange={(v) => patchA({ lastName: v })}
            errors={errors}
            locked={identityLocked}
            required
            className="sm:col-span-2"
          />
        </div>
      </fieldset>

      {/* Phone and Language */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          Telephone &amp; Language
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          <TextField
            id="secA-primaryPhone"
            label="Primary Phone #"
            type="tel"
            placeholder="(555) 555-0100"
            value={a.primaryPhone}
            onChange={(v) => patchA({ primaryPhone: v })}
            errors={errors}
            required
            className="sm:col-span-2"
          />
          <SelectField
            id="secA-primaryPhoneType"
            label="Primary Phone Type"
            value={a.primaryPhoneType}
            onChange={(v) => patchA({ primaryPhoneType: v as PhoneType })}
            options={PHONE_TYPES}
            className="sm:col-span-1"
          />
          <TextField
            id="secA-anotherPhone"
            label="Another Phone #"
            type="tel"
            placeholder="Optional"
            value={a.anotherPhone}
            onChange={(v) => patchA({ anotherPhone: v })}
            className="sm:col-span-2"
          />
          <SelectField
            id="secA-anotherPhoneType"
            label="Another Phone Type"
            value={a.anotherPhoneType}
            onChange={(v) => patchA({ anotherPhoneType: v as PhoneType })}
            options={PHONE_TYPES}
            className="sm:col-span-1"
          />
          <TextField
            id="secA-languageSpeak"
            label="What Language Do You: Speak?"
            value={a.languageSpeak}
            onChange={(v) => patchA({ languageSpeak: v })}
            className="sm:col-span-3"
          />
          <TextField
            id="secA-languageRead"
            label="What Language Do You: Read?"
            value={a.languageRead}
            onChange={(v) => patchA({ languageRead: v })}
            className="sm:col-span-3"
          />
        </div>
      </fieldset>

      {/* Home Address */}
      <fieldset className="space-y-4">
        <legend className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          <span>
            HOME ADDRESS of the persons applying for health insurance
            {!a.isHomeless && <SendProofTag detail="Home address proof dated within 6 months" />}
          </span>
          {slateMeta.residency && !a.isHomeless && <VerifiedBadge by={slateMeta.residency.by} />}
        </legend>

        <CheckboxField
          id="secA-homeless"
          label="Check here if homeless"
          checked={a.isHomeless}
          onChange={(checked) => patchA({ isHomeless: checked })}
        />

        {!a.isHomeless && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            <TextField
              id="secA-homeStreet"
              label="Street"
              value={a.homeStreet}
              onChange={(v) => patchA({ homeStreet: v })}
              errors={errors}
              locked={residencyLocked}
              required
              className="sm:col-span-4"
            />
            <TextField
              id="secA-homeApt"
              label="Apt.#"
              value={a.homeApt}
              onChange={(v) => patchA({ homeApt: v })}
              className="sm:col-span-2"
            />
            <TextField
              id="secA-homeCity"
              label="City"
              value={a.homeCity}
              onChange={(v) => patchA({ homeCity: v })}
              errors={errors}
              locked={residencyLocked}
              required
              className="sm:col-span-2"
            />
            <TextField
              id="secA-homeState"
              label="State"
              value={a.homeState}
              onChange={(v) => patchA({ homeState: v })}
              errors={errors}
              locked={residencyLocked}
              required
              className="sm:col-span-1"
            />
            <TextField
              id="secA-homeZip"
              label="Zip Code"
              value={a.homeZip}
              onChange={(v) => patchA({ homeZip: v })}
              errors={errors}
              locked={residencyLocked}
              required
              className="sm:col-span-1"
            />
            <TextField
              id="secA-homeCounty"
              label="County"
              value={a.homeCounty}
              onChange={(v) => patchA({ homeCounty: v })}
              className="sm:col-span-2"
            />
          </div>
        )}
      </fieldset>

      {/* Mailing Address */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          MAILING ADDRESS of the persons applying for health insurance if different from above
        </legend>
        <CheckboxField
          id="secA-mailingDifferent"
          label="My mailing address is different from my home address"
          checked={a.mailingDifferent}
          onChange={(checked) => patchA({ mailingDifferent: checked })}
        />
        {a.mailingDifferent && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            <TextField
              id="secA-mailingStreet"
              label="Street"
              value={a.mailingStreet}
              onChange={(v) => patchA({ mailingStreet: v })}
              errors={errors}
              required
              className="sm:col-span-4"
            />
            <TextField
              id="secA-mailingApt"
              label="Apt.#"
              value={a.mailingApt}
              onChange={(v) => patchA({ mailingApt: v })}
              className="sm:col-span-2"
            />
            <TextField
              id="secA-mailingCity"
              label="City"
              value={a.mailingCity}
              onChange={(v) => patchA({ mailingCity: v })}
              errors={errors}
              required
              className="sm:col-span-3"
            />
            <TextField
              id="secA-mailingState"
              label="State"
              value={a.mailingState}
              onChange={(v) => patchA({ mailingState: v })}
              errors={errors}
              required
              className="sm:col-span-1"
            />
            <TextField
              id="secA-mailingZip"
              label="Zip Code"
              value={a.mailingZip}
              onChange={(v) => patchA({ mailingZip: v })}
              errors={errors}
              required
              className="sm:col-span-2"
            />
          </div>
        )}
      </fieldset>

      {/* Optional contact person */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-slate-300 pb-2 text-lg font-bold text-gov-800">
          OPTIONAL: Another person to receive your Medicaid notices
        </legend>
        <CheckboxField
          id="secA-hasContact"
          label="OPTIONAL: If there is another person you would like to receive your Medicaid notices, please provide this person’s contact information."
          checked={a.hasContactPerson}
          onChange={(checked) => patchA({ hasContactPerson: checked })}
        />
        {a.hasContactPerson && (
          <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50/70 p-4">
            <div id="secA-contactPerms" tabIndex={-1} className="space-y-2 outline-none">
              <p className="text-[15px] font-semibold">I want this contact person to: (Check all that apply)</p>
              <CheckboxField
                label="Apply for and/or renew Medicaid for me"
                checked={a.contactPerson.canApplyOrRenew}
                onChange={(checked) => patchContact({ canApplyOrRenew: checked })}
              />
              <CheckboxField
                label="Discuss my Medicaid application or case, if needed"
                checked={a.contactPerson.canDiscussCase}
                onChange={(checked) => patchContact({ canDiscussCase: checked })}
              />
              <CheckboxField
                label="Get notices and correspondence"
                checked={a.contactPerson.canReceiveNotices}
                onChange={(checked) => patchContact({ canReceiveNotices: checked })}
              />
              <FieldError fieldId="secA-contactPerms" errors={errors} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id="secA-contactName"
                label="Name"
                value={a.contactPerson.name}
                onChange={(v) => patchContact({ name: v })}
                errors={errors}
                required
                className="sm:col-span-4"
              />
              <TextField
                id="secA-contactPhone"
                label="Phone #"
                type="tel"
                value={a.contactPerson.phone}
                onChange={(v) => patchContact({ phone: v })}
                errors={errors}
                required
                className="sm:col-span-2"
              />
              <TextField
                id="secA-contactStreet"
                label="Street"
                value={a.contactPerson.street}
                onChange={(v) => patchContact({ street: v })}
                className="sm:col-span-4"
              />
              <TextField
                id="secA-contactApt"
                label="Apt.#"
                value={a.contactPerson.apt}
                onChange={(v) => patchContact({ apt: v })}
                className="sm:col-span-2"
              />
              <TextField
                id="secA-contactCity"
                label="City"
                value={a.contactPerson.city}
                onChange={(v) => patchContact({ city: v })}
                className="sm:col-span-2"
              />
              <TextField
                id="secA-contactState"
                label="State"
                value={a.contactPerson.state}
                onChange={(v) => patchContact({ state: v })}
                className="sm:col-span-1"
              />
              <TextField
                id="secA-contactZip"
                label="Zip Code"
                value={a.contactPerson.zip}
                onChange={(v) => patchContact({ zip: v })}
                className="sm:col-span-1"
              />
              <SelectField
                id="secA-contactPhoneType"
                label="Phone Type"
                value={a.contactPerson.phoneType}
                onChange={(v) => patchContact({ phoneType: v as PhoneType })}
                options={PHONE_TYPES}
                className="sm:col-span-2"
              />
            </div>
          </div>
        )}
      </fieldset>

      {/* Important Notice - Alternative Formats */}
      <fieldset className="space-y-3 rounded-md border border-slate-200 bg-slate-50/70 p-4">
        <legend className="px-1 text-base font-bold text-gov-800">
          Important Notice — Options Available to Applicants Who May Be Blind or Visually Impaired
        </legend>
        <p className="text-[15px] text-slate-700">
          If you are blind or visually impaired and require information in an alternative format, check the type of mail you want to receive from us.
        </p>
        <div className="space-y-2">
          {(
            [
              { val: '', label: 'Standard notice only (no alternative format needed)' },
              { val: 'large_print', label: 'Standard notice and large print notice' },
              { val: 'data_cd', label: 'Standard notice and data CD notice' },
              { val: 'audio_cd', label: 'Standard notice and audio CD notice' },
              {
                val: 'braille',
                label:
                  'Standard notice and braille notice, if you assert that none of the other alternative formats will be equally effective for you',
              },
            ] as { val: AlternativeNoticeFormat; label: string }[]
          ).map((opt) => (
            <label key={opt.val || 'none'} className="flex cursor-pointer items-start gap-2.5 text-[15px]">
              <input
                type="radio"
                name="alt-notice-format"
                checked={a.alternativeNoticeFormat === opt.val}
                onChange={() => patchA({ alternativeNoticeFormat: opt.val })}
                className="mt-1 h-4 w-4 flex-none accent-gov-600"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-600">
          If you require another accommodation, please contact your social services district. Applications are available in large print and data formats; audio and braille versions are available for informational purposes only.
        </p>
      </fieldset>
    </div>
  )
}

export function StepHouseholdRoster({
  state,
  setState,
  slateMeta,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  slateMeta: SlateMeta
  errors: StepValidationError[]
}) {
  const updateMember = (id: string, patch: Partial<HouseholdMember>) =>
    setState((prev) => ({
      ...prev,
      householdMembers: prev.householdMembers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }))

  const addMember = () =>
    setState((prev) => ({
      ...prev,
      householdMembers: [...prev.householdMembers, createEmptyMember()],
    }))

  const removeMember = (id: string) =>
    setState((prev) => ({
      ...prev,
      householdMembers: prev.householdMembers.filter((m) => m.id !== id),
    }))

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION B — Family Information">
        <p>
          If you live in the household, start with yourself. If you do not, start with any adults who live in the household. List the full legal names of the persons applying for or already receiving Medicaid. You must provide information for family members including: parents, step-parents, and spouses. You may provide information for other family members (for example, a dependent child under the age of 21). Listing other family members may allow us to give you a higher eligibility level.
        </p>
      </SectionCallout>

      {slateMeta.household && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <span>
            Slate pre-filled your household roster from Vital Records. You can add additional household members or update applying status below.
          </span>
          <VerifiedBadge by={slateMeta.household.by} />
        </div>
      )}

      <div id="secB-roster" tabIndex={-1} className="space-y-4 outline-none">
        <FieldError fieldId="secB-roster" errors={errors} />
        {state.householdMembers.map((member, idx) => (
          <div
            key={member.id}
            className="rounded-lg border border-slate-300 bg-white p-4 shadow-xs sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-gov-800">
                Person {idx + 1} {idx === 0 ? '(Box 1 — Primary Applicant / Adult)' : ''}
              </h3>
              <div className="flex items-center gap-3">
                {member.fromSlate && slateMeta.household && (
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-brand-200">
                    From Slate Vital Records
                  </span>
                )}
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => removeMember(member.id)}
                    className="rounded border border-red-300 px-3 py-1 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    Remove person
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id={`member-${member.id}-name`}
                label="Legal First, Middle, Last Name"
                value={member.fullLegalName}
                onChange={(v) => updateMember(member.id, { fullLegalName: v })}
                errors={errors}
                locked={idx === 0 && Boolean(slateMeta.identity)}
                required
                className="sm:col-span-4"
              />
              <TextField
                id={`member-${member.id}-rel`}
                label="What is the relationship to the person in Box 1?"
                value={idx === 0 ? 'SELF' : member.relationshipToBox1}
                onChange={(v) => updateMember(member.id, { relationshipToBox1: v })}
                errors={errors}
                locked={idx === 0}
                placeholder="e.g., Spouse, Child, Step-child, Sibling"
                required={idx > 0}
                className="sm:col-span-2"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <YesNoField
                id={`member-${member.id}-applying`}
                legend="Is this person applying for health insurance?"
                value={member.isApplying}
                onChange={(v) => updateMember(member.id, { isApplying: v })}
                errors={errors}
                required
              />
              <YesNoField
                id={`member-${member.id}-parent`}
                legend="Is this person the parent of an applying child?"
                value={member.isParentOfApplyingChild}
                onChange={(v) => updateMember(member.id, { isParentOfApplyingChild: v })}
              />
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addMember}
          className="inline-flex items-center gap-2 rounded border-2 border-gov-600 bg-white px-4 py-2.5 text-[15px] font-semibold text-gov-600 hover:bg-gov-50"
        >
          + Add another household member
        </button>
      </div>

      {/* Veteran question (p. 3) */}
      <div className="space-y-3 border-t border-slate-300 pt-6">
        <YesNoField
          id="secB-veteran"
          legend="Is anyone in your household a veteran?"
          value={state.anyoneInHouseholdVeteran}
          onChange={(v) =>
            setState((prev) => ({
              ...prev,
              anyoneInHouseholdVeteran: v,
              veteranName: v === 'yes' ? prev.veteranName : '',
            }))
          }
          errors={errors}
          required
        />
        {state.anyoneInHouseholdVeteran === 'yes' && (
          <TextField
            id="secB-veteranName"
            label="If yes, name:"
            value={state.veteranName}
            onChange={(v) => setState((prev) => ({ ...prev, veteranName: v }))}
            errors={errors}
            required
            className="max-w-md"
          />
        )}
      </div>
    </div>
  )
}

const PUBLIC_COVERAGE_OPTIONS: { value: PublicCoverageType; label: string }[] = [
  { value: 'child_health_plus', label: 'Child Health Plus' },
  { value: 'medicaid', label: 'Medicaid' },
  { value: 'family_health_plus', label: 'Family Health Plus' },
]

const RACE_OPTIONS: { code: RaceCode; label: string }[] = [
  { code: 'B', label: 'B - Black or African-American' },
  { code: 'I', label: 'I - American Indian or Alaska Native' },
  { code: 'W', label: 'W - White' },
  { code: 'U', label: 'U - Unknown' },
  { code: 'A', label: 'A - Asian' },
  { code: 'P', label: 'P - Native Hawaiian or other Pacific Islander' },
]

export function StepHouseholdDetails({
  state,
  setState,
  slateMeta,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  slateMeta: SlateMeta
  errors: StepValidationError[]
}) {
  const updateMember = (id: string, patch: Partial<HouseholdMember>) =>
    setState((prev) => ({
      ...prev,
      householdMembers: prev.householdMembers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }))

  const toggleCoverage = (member: HouseholdMember, item: PublicCoverageType) => {
    const exists = member.publicCoverageHistory.includes(item)
    updateMember(member.id, {
      publicCoverageHistory: exists
        ? member.publicCoverageHistory.filter((x) => x !== item)
        : [...member.publicCoverageHistory, item],
    })
  }

  const toggleRace = (member: HouseholdMember, code: RaceCode) => {
    const exists = member.raceCodes.includes(code)
    updateMember(member.id, {
      raceCodes: exists ? member.raceCodes.filter((x) => x !== code) : [...member.raceCodes, code],
    })
  }

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION B — Family Information (Per-Person Details)">
        <p>
          Applicants who are pregnant or under age 19 may be eligible for insurance regardless of immigration status. Your right to access State benefits and/or services is ensured regardless of your sex, gender identity, or expression. If you would like to provide us with how you or your household members currently identify, please also select gender identity.
        </p>
        <p className="text-sm text-slate-600">
          Social Security Number: A Social Security Number should be provided for all persons applying, if the person has one. If the person does not have a Social Security Number, leave this box blank. SSNs are not required for non-applying family members or non-qualified non-citizens.
        </p>
      </SectionCallout>

      {state.householdMembers.map((member, idx) => {
        const isBox1 = idx === 0
        const dobLocked = isBox1 && Boolean(slateMeta.identity)
        const showAapiSubgroup = member.raceCodes.includes('A') || member.raceCodes.includes('P')

        return (
          <fieldset
            key={member.id}
            className="space-y-5 rounded-lg border border-slate-300 bg-white p-4 shadow-xs sm:p-5"
          >
            <legend className="px-2 text-lg font-bold text-gov-800">
              {member.fullLegalName.trim() || `Person ${idx + 1}`}{' '}
              <span className="text-sm font-normal text-slate-600">
                ({member.relationshipToBox1 || 'Household member'} ·{' '}
                {member.isApplying === 'yes' ? 'Applying' : 'Not applying'})
              </span>
            </legend>

            {/* Birth details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id={`detail-${member.id}-birthName`}
                label="This person’s birth name before they were married"
                value={member.birthNameBeforeMarriage}
                onChange={(v) => updateMember(member.id, { birthNameBeforeMarriage: v })}
                placeholder="Optional"
                className="sm:col-span-6"
              />
              <TextField
                id={`detail-${member.id}-birthCity`}
                label="City of Birth"
                value={member.birthCity}
                onChange={(v) => updateMember(member.id, { birthCity: v })}
                className="sm:col-span-2"
              />
              <TextField
                id={`detail-${member.id}-birthState`}
                label="State of Birth"
                value={member.birthState}
                onChange={(v) => updateMember(member.id, { birthState: v })}
                className="sm:col-span-2"
              />
              <TextField
                id={`detail-${member.id}-birthCountry`}
                label="Country of Birth"
                value={member.birthCountry}
                onChange={(v) => updateMember(member.id, { birthCountry: v })}
                className="sm:col-span-2"
              />
            </div>

            {/* DOB, Sex, Gender Identity */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <TextField
                id={`detail-${member.id}-dob`}
                label="Date of Birth"
                type="date"
                value={member.dateOfBirth}
                onChange={(v) => updateMember(member.id, { dateOfBirth: v })}
                errors={errors}
                locked={dobLocked}
                proofTag={member.isApplying === 'yes'}
                required
                className="sm:col-span-2"
              />
              <SelectField
                id={`detail-${member.id}-sex`}
                label="Sex"
                value={member.sex}
                onChange={(v) => updateMember(member.id, { sex: v as SexOption })}
                errors={errors}
                required
                options={[
                  { value: '', label: 'Select…' },
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'x', label: 'X' },
                ]}
                className="sm:col-span-2"
              />
              <SelectField
                id={`detail-${member.id}-gender`}
                label="Gender Identity (optional)"
                help="Gender identity is how you perceive yourself and what you call yourself."
                value={member.genderIdentity}
                onChange={(v) => updateMember(member.id, { genderIdentity: v as GenderIdentityOption })}
                options={[
                  { value: '', label: 'Prefer not to answer' },
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'non_binary', label: 'Non-Binary / Non-Conforming' },
                  { value: 'x', label: 'X' },
                  { value: 'transgender', label: 'Transgender' },
                  { value: 'different', label: 'Different Identity' },
                ]}
                className="sm:col-span-2"
              />
              {member.genderIdentity === 'different' && (
                <TextField
                  id={`detail-${member.id}-genderDesc`}
                  label="Describe your identity (optional)"
                  value={member.genderIdentityDescription}
                  onChange={(v) => updateMember(member.id, { genderIdentityDescription: v })}
                  className="sm:col-span-6"
                />
              )}
            </div>

            {/* Pregnancy */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <YesNoField
                id={`detail-${member.id}-pregnant`}
                legend="Is this person pregnant?"
                help="A pregnant person counts as two people when determining family size."
                value={member.isPregnant}
                onChange={(v) =>
                  updateMember(member.id, { isPregnant: v, dueDate: v === 'yes' ? member.dueDate : '' })
                }
              />
              {member.isPregnant === 'yes' && (
                <TextField
                  id={`detail-${member.id}-dueDate`}
                  label="What is the due date?"
                  type="date"
                  value={member.dueDate}
                  onChange={(v) => updateMember(member.id, { dueDate: v })}
                  errors={errors}
                  required
                />
              )}
            </div>

            {/* Prior public health coverage + SSN */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-slate-200 p-4">
                <p className="text-[15px] font-semibold">
                  If this person has or had public health coverage in the past, check the box that applies.
                </p>
                <div className="mt-2.5 space-y-2">
                  {PUBLIC_COVERAGE_OPTIONS.map((opt) => (
                    <CheckboxField
                      key={opt.value}
                      label={opt.label}
                      checked={member.publicCoverageHistory.includes(opt.value)}
                      onChange={() => toggleCoverage(member, opt.value)}
                    />
                  ))}
                </div>
                <TextField
                  id={`detail-${member.id}-benefitId`}
                  label="ID Number from Benefit Card/Plan Card, if known:"
                  value={member.benefitCardId}
                  onChange={(v) => updateMember(member.id, { benefitCardId: v })}
                  className="mt-3"
                />
              </div>

              <div className="space-y-3 rounded-md border border-slate-200 p-4">
                <TextField
                  id={`detail-${member.id}-ssn`}
                  label="Social Security Number (if you have one)"
                  value={member.ssn}
                  onChange={(v) => updateMember(member.id, { ssn: v })}
                  placeholder="000-00-0000 (leave blank if none)"
                  help="Not required for non-applying family members or non-qualified non-citizens."
                />
                {member.ssnLast4Verified && (
                  <p className="rounded bg-brand-50 px-3 py-2 text-xs text-brand-900">
                    Slate verified SSN ending in <strong>•••-••-{member.ssnLast4Verified}</strong> via DMV. Last four digits do not replace entering a full SSN if required.
                  </p>
                )}
              </div>
            </div>

            {/* Citizenship / Immigration Status */}
            {member.isApplying === 'yes' && (
              <div
                id={`detail-${member.id}-citizenship`}
                tabIndex={-1}
                className="rounded-md border border-slate-200 p-4 outline-none"
              >
                <p className="text-[15px] font-semibold">
                  Please mark one box that indicates your current Citizenship or Immigration Status.
                  <span className="ml-1 text-red-700" aria-hidden="true">*</span>
                  <SendProofTag />
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      { val: 'us_citizen', label: 'U.S. Citizen' },
                      { val: 'immigrant', label: 'Immigrant / non-citizen' },
                      { val: 'non_immigrant', label: 'Non-immigrant (Visa holder)' },
                      { val: 'none', label: 'None of the above' },
                    ] as { val: CitizenshipStatus; label: string }[]
                  ).map((opt) => (
                    <label
                      key={opt.val}
                      className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-[15px] ${
                        member.citizenshipStatus === opt.val
                          ? 'border-gov-600 bg-gov-50 font-semibold text-gov-800'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`cit-${member.id}`}
                        checked={member.citizenshipStatus === opt.val}
                        onChange={() => updateMember(member.id, { citizenshipStatus: opt.val })}
                        className="h-4 w-4 accent-gov-600"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
                <FieldError fieldId={`detail-${member.id}-citizenship`} errors={errors} />
                {member.citizenshipStatus === 'immigrant' && (
                  <TextField
                    id={`detail-${member.id}-immDate`}
                    label="Enter the date you received your immigration status"
                    type="date"
                    value={member.immigrationStatusDate}
                    onChange={(v) => updateMember(member.id, { immigrationStatusDate: v })}
                    errors={errors}
                    required
                    className="mt-3 max-w-xs"
                  />
                )}
              </div>
            )}

            {/* Race / Ethnic Group (Optional) & IHS */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-slate-200 p-4">
                <p className="text-[15px] font-semibold">Race / Ethnic Group (Optional)</p>
                <p className="mt-0.5 text-xs text-slate-600">You may pick more than one.</p>
                <div className="mt-2.5 space-y-1.5">
                  {RACE_OPTIONS.map((r) => (
                    <CheckboxField
                      key={r.code}
                      label={r.label}
                      checked={member.raceCodes.includes(r.code)}
                      onChange={() => toggleRace(member, r.code)}
                    />
                  ))}
                </div>
                {showAapiSubgroup && (
                  <TextField
                    id={`detail-${member.id}-aapi`}
                    label="Other Asian American/Pacific Islander (optional) — Please identify your AAPI subgroup"
                    placeholder="e.g., Chinese, Filipino, Korean, Native Hawaiian, Samoan…"
                    value={member.aapiSubgroup}
                    onChange={(v) => updateMember(member.id, { aapiSubgroup: v })}
                    className="mt-3"
                  />
                )}
                <div className="mt-3 border-t border-slate-200 pt-2.5">
                  <p className="mb-1 text-sm font-medium text-slate-700">
                    Please also tell us if you are Hispanic or Latino
                  </p>
                  <CheckboxField
                    label="H - Hispanic or Latino"
                    checked={member.isHispanicOrLatino}
                    onChange={(checked) => updateMember(member.id, { isHispanicOrLatino: checked })}
                  />
                </div>
              </div>

              <YesNoField
                id={`detail-${member.id}-ihs`}
                legend="Have you ever received a service from the Indian Health Service (IHS), a Tribal Health Program, an Urban Indian Health Program or through a referral from IHS or one of these programs?"
                value={member.receivedIhsService}
                onChange={(v) => updateMember(member.id, { receivedIhsService: v })}
              />
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}
