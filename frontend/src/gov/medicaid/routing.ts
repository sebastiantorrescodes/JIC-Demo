import type { AgencyData } from '../../api.ts'
import {
  ALL_STEP_DEFINITIONS,
  MEDICAID_SCHEMA_VERSION,
  buildDemoScenario,
  createEmptyMember,
  nextRowId,
} from './types.ts'
import type {
  EvidenceRequirement,
  HouseholdMember,
  MedicaidFormState,
  SignatureEntry,
  SlateMeta,
  StepDefinition,
  StepId,
  StepValidationError,
} from './types.ts'

export interface MedicaidRouteFlags {
  mspOnly: boolean
  anyApplyingAge65OrOlder: boolean
  anyApplyingAdult: boolean
  allApplyingPregnantOrUnder19: boolean
  allApplyingUnder19: boolean
  anyApplyingHasMedicare: boolean
  needsSupplementA: boolean
  supplementATriggers: string[]
  needsNursingHomeSections: boolean
  skipHousingAndCare: boolean
  skipHealthPlan: boolean
  skipAbsentParentSpouse: boolean
  sectionHExemptNotice: boolean
  requiresSpouseSupplementSignature: boolean
}

export function calculateAge(dobIso: string, refDate = new Date()): number | null {
  if (!dobIso) return null
  const parsed = new Date(`${dobIso}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return null
  let age = refDate.getFullYear() - parsed.getFullYear()
  const monthDiff = refDate.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && refDate.getDate() < parsed.getDate())) {
    age -= 1
  }
  return age
}

export function getApplyingMembers(state: MedicaidFormState): HouseholdMember[] {
  return state.householdMembers.filter((m) => m.isApplying === 'yes')
}

export function getApplyingAdults(state: MedicaidFormState): HouseholdMember[] {
  const applying = getApplyingMembers(state)
  const adults = applying.filter((m) => {
    const age = calculateAge(m.dateOfBirth)
    return age === null || age >= 18
  })
  if (adults.length > 0) return adults
  return applying.slice(0, 1)
}

export function computeRouteFlags(state: MedicaidFormState): MedicaidRouteFlags {
  const applying = getApplyingMembers(state)
  const mspOnly = state.sectionD.hasMedicare === 'yes' && state.sectionD.applyingForMspOnly

  const ages = applying.map((m) => calculateAge(m.dateOfBirth))
  const anyApplyingAge65OrOlder = ages.some((age) => age !== null && age >= 65)
  const anyApplyingAdult = ages.some((age) => age === null || age >= 18)
  const allApplyingUnder19 = applying.length > 0 && ages.every((age) => age !== null && age < 19)
  const allApplyingPregnantOrUnder19 =
    applying.length > 0 &&
    applying.every((m, idx) => m.isPregnant === 'yes' || (ages[idx] !== null && (ages[idx] as number) < 19))

  const anyApplyingHasMedicare = state.sectionD.hasMedicare === 'yes'

  const supplementATriggers: string[] = []
  if (!mspOnly) {
    if (anyApplyingAge65OrOlder) supplementATriggers.push('Applicant age 65 or older')
    if (state.sectionD.hasMedicare === 'yes') supplementATriggers.push('Applicant has Medicare (Section D, Question 1)')
    if (state.sectionF.inFacilityOrNursingHome === 'yes') {
      supplementATriggers.push('Residential treatment facility or nursing home care (Section F, Question 1)')
    }
    if (state.sectionF.isBlindDisabledOrChronicallyIll === 'yes') {
      supplementATriggers.push('Blind, disabled, or chronically ill (Section F, Question 2)')
    }
  }

  const needsSupplementA = !mspOnly && supplementATriggers.length > 0
  const needsNursingHomeSections =
    needsSupplementA &&
    (state.sectionF.inFacilityOrNursingHome === 'yes' || state.supplementA.careServiceType === 'nursing_home')

  const skipHousingAndCare = mspOnly
  const skipAbsentParentSpouse = mspOnly
  const skipHealthPlan = mspOnly || anyApplyingHasMedicare
  const sectionHExemptNotice = !mspOnly && allApplyingPregnantOrUnder19

  const hasLivingSpouseInHousehold = state.householdMembers.some(
    (m) => m.relationshipToBox1.trim().toLowerCase() === 'spouse',
  )
  const hasLivingSpouseOnSupplement =
    state.supplementA.hasSpouseNotListedAbove === 'yes' && state.supplementA.spouseDeceased !== 'yes'
  const requiresSpouseSupplementSignature =
    needsSupplementA &&
    state.supplementA.spouseDeceased !== 'yes' &&
    (hasLivingSpouseOnSupplement || hasLivingSpouseInHousehold)

  return {
    mspOnly,
    anyApplyingAge65OrOlder,
    anyApplyingAdult,
    allApplyingPregnantOrUnder19,
    allApplyingUnder19,
    anyApplyingHasMedicare,
    needsSupplementA,
    supplementATriggers,
    needsNursingHomeSections,
    skipHousingAndCare,
    skipHealthPlan,
    skipAbsentParentSpouse,
    sectionHExemptNotice,
    requiresSpouseSupplementSignature,
  }
}

export function getActiveSteps(state: MedicaidFormState): StepDefinition[] {
  const flags = computeRouteFlags(state)
  const ids: StepId[] = [
    'about_you',
    'household_roster',
    'household_details',
    'income',
    'work_school_support',
    'health_insurance',
  ]

  if (!flags.skipHousingAndCare) {
    ids.push('housing_and_care')
  }

  ids.push('medical_bills_health')

  if (!flags.skipAbsentParentSpouse) {
    ids.push('absent_parent_spouse')
  }

  if (!flags.skipHealthPlan) {
    ids.push('health_plan')
  }

  if (flags.needsSupplementA) {
    ids.push(
      'supp_applicant_spouse',
      'supp_care_services',
      'supp_bank_retirement',
      'supp_investments_insurance',
      'supp_burial_trusts_vehicles',
      'supp_home_property',
    )
    if (flags.needsNursingHomeSections) {
      ids.push('supp_asset_transfers', 'supp_tax_returns')
    }
  }

  ids.push('supporting_documents', 'review', 'sign_and_submit')
  return ids.map((id) => ALL_STEP_DEFINITIONS[id])
}

export function syncDerivedCollections(state: MedicaidFormState): MedicaidFormState {
  const applying = getApplyingMembers(state)
  const applyingAdults = getApplyingAdults(state)

  // Keep Supplement A applicant rows aligned with applying household members if none manually added yet
  let suppApplicants = state.supplementA.applicants
  if (suppApplicants.length === 0 && applying.length > 0) {
    suppApplicants = applying.map((m) => {
      const parts = m.fullLegalName.trim().split(/\s+/).filter(Boolean)
      const first = parts[0] ?? ''
      const last = parts.length > 1 ? parts[parts.length - 1] : ''
      const middle = parts.length > 2 ? parts[1].charAt(0) : ''
      return {
        id: nextRowId('supp_app'),
        memberId: m.id,
        legalLastName: last,
        legalFirstName: first,
        middleInitial: middle,
        maritalStatus: '',
        ssn: m.ssn,
        dateOfBirth: m.dateOfBirth,
        dateOfDeath: '',
      }
    })
  }

  // Keep adult signatures aligned with applying adults
  const existingSigMap = new Map(state.sectionJ.adultSignatures.map((s) => [s.id, s]))
  const adultSignatures: SignatureEntry[] = applyingAdults.map((m, idx) => {
    const sigId = `sig_${m.id}`
    const existing = existingSigMap.get(sigId)
    const label = m.fullLegalName.trim() || `Applying adult ${idx + 1}`
    return existing
      ? { ...existing, signerLabel: label }
      : { id: sigId, signerLabel: label, signatureName: '', dateSigned: '' }
  })

  // If Section F Q1 is yes and careServiceType is unset, default to nursing_home
  const careServiceType =
    !state.supplementA.careServiceType && state.sectionF.inFacilityOrNursingHome === 'yes'
      ? 'nursing_home'
      : state.supplementA.careServiceType

  return {
    ...state,
    supplementA: {
      ...state.supplementA,
      applicants: suppApplicants,
      careServiceType,
    },
    sectionJ: {
      ...state.sectionJ,
      adultSignatures,
    },
  }
}

export function deriveEvidenceRequirements(
  state: MedicaidFormState,
  slateMeta: SlateMeta,
): EvidenceRequirement[] {
  const flags = computeRouteFlags(state)
  const uploads = state.documentUploads
  const items: EvidenceRequirement[] = []

  const pushItem = (
    item: Omit<EvidenceRequirement, 'status' | 'verifiedBy' | 'uploadedFileName'>,
  ) => {
    const scopeMeta = item.slateScope ? slateMeta[item.slateScope] : undefined
    const isVerified = Boolean(item.slateSatisfies && scopeMeta)
    const uploadedFile = uploads[item.id]
    const status: EvidenceRequirement['status'] = isVerified
      ? 'verified'
      : uploadedFile
        ? 'uploaded'
        : 'needed'
    items.push({
      ...item,
      status,
      verifiedBy: isVerified ? scopeMeta?.by : undefined,
      uploadedFileName: uploadedFile,
    })
  }

  // 1. Home address (Section A)
  if (!state.sectionA.isHomeless) {
    pushItem({
      id: 'home_address',
      title: 'Proof of Home Address',
      sourceRef: 'DOH-4220 Section A, p. 1 · DOH-4220I p. 5',
      triggeredBy: 'Required for applicants with a home address (must be dated within 6 months).',
      examples: [
        'Lease, letter, or rent receipt with your home address from landlord',
        'Utility bill (gas, electric, phone, cable, fuel, or water)',
        'Property tax records or mortgage statement',
        "Driver's license (if issued in the past 6 months) or government ID card with address",
      ],
      slateScope: 'residency',
      slateSatisfies: true,
      requiredForSubmission: true,
    })
  }

  // 2. Identity, Citizenship / Immigration Status, and Date of Birth (Section B)
  // Per DOH-4220I p. 1: Medicare beneficiaries do not need to document citizenship or identity.
  const applying = getApplyingMembers(state)
  if (!flags.anyApplyingHasMedicare) {
    applying.forEach((member, idx) => {
      const displayName = member.fullLegalName.trim() || `Applying person ${idx + 1}`
      const isBox1 = idx === 0 && member.id === state.householdMembers[0]?.id
      const isNonCitizen =
        member.citizenshipStatus === 'immigrant' || member.citizenshipStatus === 'non_immigrant'
      pushItem({
        id: `identity_${member.id}`,
        title: isNonCitizen
          ? `Proof of Immigration Status, Identity, and Date of Birth — ${displayName}`
          : `Proof of Identity, U.S. Citizenship, and Date of Birth — ${displayName}`,
        sourceRef: 'DOH-4220 Section B, pp. 2–3 · DOH-4220I pp. 4–5',
        triggeredBy: `Applying household member (${displayName}).`,
        examples: isNonCitizen
          ? [
              'I-551 Permanent Resident Card ("Green Card") or I-766 Employment Authorization Card',
              'I-94 Arrival/Departure Record or USCIS Form I-797 (plus photo ID)',
            ]
          : [
              'U.S. passport/card, Certificate of Naturalization, or NYS Enhanced Driver’s License',
              'OR U.S. Birth Certificate + State Driver’s license / photo ID card',
            ],
        slateScope: isBox1 ? 'identity' : undefined,
        slateSatisfies: isBox1 && !isNonCitizen,
        slateNote: isBox1
          ? isNonCitizen
            ? 'Slate verifies DMV identity/DOB, but USCIS immigration status documentation must still be provided.'
            : undefined
          : 'Slate identity covers the primary applicant only; additional household members still need documentation.',
        requiredForSubmission: true,
      })
    })
  }

  // 3. Proof of Current Income (Section C)
  const hasAnyIncome =
    state.sectionC.earnings.length > 0 ||
    state.sectionC.unearned.length > 0 ||
    state.sectionC.contributions.length > 0 ||
    state.sectionC.otherIncome.length > 0
  if (hasAnyIncome) {
    const onlyPayrollWages =
      state.sectionC.earnings.length > 0 &&
      !state.sectionC.isSelfEmployed &&
      state.sectionC.unearned.length === 0 &&
      state.sectionC.contributions.length === 0 &&
      state.sectionC.otherIncome.length === 0
    pushItem({
      id: 'income_current',
      title: 'Proof of Current Income (Last 4 Weeks, Before Taxes)',
      sourceRef: 'DOH-4220 Section C, p. 4 · DOH-4220I p. 5',
      triggeredBy: 'One proof for each type of income listed in Section C.',
      examples: [
        'Wages/Salary: Paycheck stubs, signed employer letter on letterhead, or payroll records',
        'Self-Employment: Current signed tax return with all schedules or earnings/expenses records',
        'Unearned: Social Security award letter, pension statement, unemployment benefit statement, or court letter',
      ],
      slateScope: 'income',
      slateSatisfies: onlyPayrollWages,
      slateNote: onlyPayrollWages
        ? undefined
        : 'Slate verifies primary employer payroll wages, but self-employment or unearned/other income sources still require manual documentation.',
      requiredForSubmission: true,
    })
  }

  // 4. Student status (employed college student)
  if (
    state.sectionC.isStudent === 'yes' &&
    (state.sectionC.studentLevel === 'undergraduate' || state.sectionC.studentLevel === 'graduate') &&
    state.sectionC.earnings.length > 0
  ) {
    pushItem({
      id: 'student_status',
      title: 'Proof of Student Status (Employed College Student)',
      sourceRef: 'DOH-4220 Section C, Q3 · DOH-4220I p. 6',
      triggeredBy: `Student listed (${state.sectionC.studentName || 'household member'}) with earned income.`,
      examples: ['Copy of class schedule', 'Statement from college or university'],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 5. Dependent / childcare expenses (Section C Q4)
  if (state.sectionC.paysForCare === 'yes') {
    pushItem({
      id: 'dependent_care',
      title: 'Proof of Childcare or Disabled Adult Care Payments',
      sourceRef: 'DOH-4220 Section C, Q4 · DOH-4220I p. 6',
      triggeredBy: 'Answered Yes to paying for childcare or disabled adult care while working or going to school.',
      examples: [
        'Written statement from day care center or child/adult care provider',
        'Canceled checks or receipts showing your payments',
      ],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 6. Court-ordered support (Section C Q6)
  if (state.sectionC.paysCourtOrderedSupport === 'yes') {
    pushItem({
      id: 'court_ordered_support',
      title: 'Proof of Court-Ordered Support',
      sourceRef: 'DOH-4220 Section C, Q6 · DOH-4220I p. 6',
      triggeredBy: 'Answered Yes to required court-ordered support payments.',
      examples: ['Court Order'],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 7. Medicare proof (Section D Q1)
  if (state.sectionD.hasMedicare === 'yes') {
    pushItem({
      id: 'medicare_proof',
      title: 'Copy of Medicare Card (Red, White, and Blue Card)',
      sourceRef: 'DOH-4220 Section D, Q1 · DOH-4220I p. 6',
      triggeredBy: 'Answered Yes to anyone applying having Medicare.',
      examples: ['Medicare Card (Red, White and Blue Card)', 'Medicare Award Letter'],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  } else if (state.sectionD.hasMedicare === 'no' && flags.anyApplyingAge65OrOlder) {
    pushItem({
      id: 'medicare_application_proof',
      title: 'Confirmation of Medicare Application or Denial Letter',
      sourceRef: 'DOH-4220 Section D, Q1 · DOH-4220I pp. 2 & 6',
      triggeredBy: 'Applicant is age 65+ and does not currently have Medicare.',
      examples: ['Confirmation of Medicare Application', 'Medicare Award or Denial Letter'],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 8. Commercial / LTC health insurance (Section D Q2)
  if (state.sectionD.hasOtherCommercialInsurance === 'yes') {
    pushItem({
      id: 'commercial_insurance',
      title: 'Proof of Other Commercial / Long-Term Care Health Insurance',
      sourceRef: 'DOH-4220 Section D, Q2 · DOH-4220I p. 6',
      triggeredBy: 'Answered Yes to having other commercial or long-term care health insurance.',
      examples: ['Front and back copy of the insurance card', 'Insurance policy or Certificate of Insurance'],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 9. Separate water payment (Section E Q2)
  if (!flags.skipHousingAndCare && state.sectionE.paysWaterSeparately === 'yes') {
    pushItem({
      id: 'water_bill',
      title: 'Proof of Separate Water Payment',
      sourceRef: 'DOH-4220 Section E, Q2, p. 5',
      triggeredBy: 'Reported paying for water separately from rent/mortgage.',
      examples: ['Recent water utility bill or payment statement'],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 10. Medical bills in past 3 months (Section G Q1)
  if (state.sectionG.hasRecentMedicalBills === 'yes') {
    pushItem({
      id: 'recent_medical_bills',
      title: 'Medical Bills & Retroactive Income/Address Proof (Past 3 Months)',
      sourceRef: 'DOH-4220 Section G, Q1, p. 6 · DOH-4220I p. 6',
      triggeredBy: `Medical or prescription bills reported for ${state.sectionG.recentBillsMonths || 'past 3 months'}.`,
      examples: [
        'Copies of medical or prescription bills (plus proof of payment if seeking reimbursement)',
        'Proof of income for each month in which the expense was incurred',
        'Proof of residency for those months if different from Section A',
      ],
      slateSatisfies: false,
      requiredForSubmission: true,
    })
  }

  // 11. Supplement A proof triggers
  if (flags.needsSupplementA) {
    if (state.supplementA.isCertifiedBlind === 'yes') {
      pushItem({
        id: 'supp_certified_blind',
        title: 'Proof of Certified Blindness',
        sourceRef: 'Supplement A (DOH-5178A) Section A.1, p. 1',
        triggeredBy: 'Answered Yes to Certified Blind by the Commission for the Blind and Visually Handicapped.',
        examples: ['Certification letter from the Commission for the Blind and Visually Handicapped'],
        slateSatisfies: false,
        requiredForSubmission: true,
      })
    }

    const requiresResourceDocs =
      state.supplementA.careServiceType === 'community_ltc' ||
      state.supplementA.careServiceType === 'nursing_home'
    const periodLabel =
      state.supplementA.careServiceType === 'nursing_home' ? 'past 60 months' : 'current period'

    if (requiresResourceDocs) {
      if (!state.supplementA.noInvestments && state.supplementA.investments.length > 0) {
        pushItem({
          id: 'supp_investments',
          title: `Documentation of Annuities, Stocks, Bonds, and Mutual Funds (${periodLabel})`,
          sourceRef: 'Supplement A (DOH-5178A) Sections B & C.3, pp. 3–4',
          triggeredBy: 'Investments or annuities listed for community-based LTC or nursing home coverage.',
          examples: ['Statements for annuities, stocks, bonds, and mutual funds for the required period'],
          slateSatisfies: false,
          requiredForSubmission: true,
        })
      }
      if (!state.supplementA.noLifeInsurance && state.supplementA.lifeInsurance.length > 0) {
        pushItem({
          id: 'supp_life_insurance',
          title: `Life Insurance Policy Documentation (${periodLabel})`,
          sourceRef: 'Supplement A (DOH-5178A) Sections B & C.4, pp. 3 & 5',
          triggeredBy: 'Life insurance policies listed for community-based LTC or nursing home coverage.',
          examples: ['Copy of life insurance policy showing face value and cash surrender value'],
          slateSatisfies: false,
          requiredForSubmission: true,
        })
      }
      if (
        !state.supplementA.noBurialAssets &&
        (state.supplementA.hasPrePaidFuneral === 'yes' ||
          state.supplementA.hasBurialPlot === 'yes' ||
          state.supplementA.hasBurialBankFund === 'yes' ||
          state.supplementA.applicantHasBurialLifeInsurance === 'yes' ||
          state.supplementA.spouseHasBurialLifeInsurance === 'yes')
      ) {
        pushItem({
          id: 'supp_burial_assets',
          title: `Burial Agreement, Plot Deed, or Burial Fund Copies (${periodLabel})`,
          sourceRef: 'Supplement A (DOH-5178A) Sections B & C.5, pp. 3 & 5',
          triggeredBy: 'Burial assets or pre-paid funeral contracts reported in Section C.5.',
          examples: ['Copy of pre-paid funeral agreement, burial plot deed, or dedicated burial bank account statement'],
          slateSatisfies: false,
          requiredForSubmission: true,
        })
      }
      if (!state.supplementA.noTrusts && state.supplementA.trusts.length > 0) {
        pushItem({
          id: 'supp_trusts',
          title: `Trust Document and Current Schedule of Trust Assets (${periodLabel})`,
          sourceRef: 'Supplement A (DOH-5178A) Sections B & C.6, pp. 3 & 5',
          triggeredBy: 'Trust accounts listed in Section C.6.',
          examples: ['Complete copy of trust agreement and current schedule of trust assets'],
          slateSatisfies: false,
          requiredForSubmission: true,
        })
      }
    }

    if (state.supplementA.ownsHomeOrLifeEstate === 'yes' && state.supplementA.hasLegalImpedimentToSell) {
      pushItem({
        id: 'supp_legal_impediment',
        title: 'Proof of Legal Impediment Preventing Sale of Home',
        sourceRef: 'Supplement A (DOH-5178A) Section D.2, p. 6',
        triggeredBy: 'Indicated a legal impediment preventing sale of the home.',
        examples: ['Court order, deed restriction, or attorney documentation of legal impediment'],
        slateSatisfies: false,
        requiredForSubmission: true,
      })
    }

    if (state.supplementA.ownsOtherRealProperty === 'yes') {
      pushItem({
        id: 'supp_other_property_deed',
        title: 'Deed for Real Property Other Than Your Home',
        sourceRef: 'Supplement A (DOH-5178A) Section E, p. 6 · DOH-4220I p. 6',
        triggeredBy: 'Reported owning or holding a legal interest in other real property.',
        examples: ['Deed, tax assessment, or equity statement for each non-homestead property'],
        slateSatisfies: false,
        requiredForSubmission: true,
      })
    }

    if (flags.needsNursingHomeSections) {
      if (state.supplementA.gaveFacilityDeposit === 'yes') {
        pushItem({
          id: 'supp_facility_deposit',
          title: 'Copy of Health Care or Residential Facility Deposit Agreement',
          sourceRef: 'Supplement A (DOH-5178A) Section F.2, p. 7',
          triggeredBy: 'Answered Yes to giving a deposit to a health care or residential facility.',
          examples: ['Copy of nursing home, assisted living, or life care facility deposit agreement'],
          slateSatisfies: false,
          requiredForSubmission: true,
        })
      }
      if (state.supplementA.filedUsTaxReturnsLast4Years === 'yes') {
        pushItem({
          id: 'supp_tax_returns_4yr',
          title: 'Complete U.S. Income Tax Returns for the Last Four Years (All Schedules & Attachments)',
          sourceRef: 'Supplement A (DOH-5178A) Section G, p. 7',
          triggeredBy: 'Answered Yes to filing U.S. income tax returns in the last four years.',
          examples: [
            'Complete signed copies of federal Form 1040 returns for the last 4 years including all schedules and attachments',
          ],
          slateScope: 'tax',
          slateSatisfies: false,
          slateNote: slateMeta.tax
            ? 'Slate verified the most recent tax year summary (AGI & filing status), which does not replace 4 years of complete returns with all schedules.'
            : 'Four full years of federal tax returns with schedules are required for nursing home coverage.',
          requiredForSubmission: true,
        })
      }
    }
  }

  return items
}

export function computeCertifiedAnswersHash(state: MedicaidFormState): string {
  const payload = buildSubmissionPayload(state, {})
  const { sectionJ: _ignored, ...certifiable } = payload
  void _ignored
  return JSON.stringify(certifiable)
}

export function validateStep(
  stepId: StepId,
  state: MedicaidFormState,
  slateMeta: SlateMeta,
): StepValidationError[] {
  const errors: StepValidationError[] = []
  const req = (fieldId: string, val: string | undefined | null, message: string) => {
    if (!val || !val.trim()) errors.push({ fieldId, message })
  }

  const flags = computeRouteFlags(state)

  switch (stepId) {
    case 'about_you': {
      const a = state.sectionA
      req('secA-firstName', a.firstName, 'Enter your legal first name.')
      req('secA-lastName', a.lastName, 'Enter your legal last name.')
      req('secA-primaryPhone', a.primaryPhone, 'Enter a primary phone number.')
      if (!a.isHomeless) {
        req('secA-homeStreet', a.homeStreet, 'Enter your home street address, or check "Check here if homeless".')
        req('secA-homeCity', a.homeCity, 'Enter your home city.')
        req('secA-homeState', a.homeState, 'Enter your home state.')
        req('secA-homeZip', a.homeZip, 'Enter your home ZIP code.')
      }
      if (a.mailingDifferent) {
        req('secA-mailingStreet', a.mailingStreet, 'Enter your mailing street address.')
        req('secA-mailingCity', a.mailingCity, 'Enter your mailing city.')
        req('secA-mailingState', a.mailingState, 'Enter your mailing state.')
        req('secA-mailingZip', a.mailingZip, 'Enter your mailing ZIP code.')
      }
      if (a.hasContactPerson) {
        req('secA-contactName', a.contactPerson.name, 'Enter the optional contact person’s name.')
        req('secA-contactPhone', a.contactPerson.phone, 'Enter the optional contact person’s phone number.')
        if (
          !a.contactPerson.canApplyOrRenew &&
          !a.contactPerson.canDiscussCase &&
          !a.contactPerson.canReceiveNotices
        ) {
          errors.push({
            fieldId: 'secA-contactPerms',
            message: 'Select at least one permission for the contact person.',
          })
        }
      }
      break
    }

    case 'household_roster': {
      if (state.householdMembers.length === 0) {
        errors.push({ fieldId: 'secB-roster', message: 'Add at least one person living in the household.' })
      }
      state.householdMembers.forEach((m, idx) => {
        req(`member-${m.id}-name`, m.fullLegalName, `Enter the full legal name for Person ${idx + 1}.`)
        if (!m.isApplying) {
          errors.push({
            fieldId: `member-${m.id}-applying`,
            message: `Select Yes or No for whether ${m.fullLegalName || `Person ${idx + 1}`} is applying for health insurance.`,
          })
        }
        if (idx > 0) {
          req(
            `member-${m.id}-rel`,
            m.relationshipToBox1,
            `Enter the relationship to the person in Box 1 for ${m.fullLegalName || `Person ${idx + 1}`}.`,
          )
        }
      })
      if (getApplyingMembers(state).length === 0) {
        errors.push({
          fieldId: 'secB-roster',
          message: 'At least one household member must be applying for health insurance.',
        })
      }
      if (!state.anyoneInHouseholdVeteran) {
        errors.push({
          fieldId: 'secB-veteran',
          message: 'Select Yes or No for whether anyone in your household is a veteran.',
        })
      } else if (state.anyoneInHouseholdVeteran === 'yes') {
        req('secB-veteranName', state.veteranName, 'Enter the name of the veteran in your household.')
      }
      break
    }

    case 'household_details': {
      state.householdMembers.forEach((m, idx) => {
        const label = m.fullLegalName.trim() || `Person ${idx + 1}`
        req(`detail-${m.id}-dob`, m.dateOfBirth, `Enter the Date of Birth for ${label}.`)
        if (!m.sex) {
          errors.push({ fieldId: `detail-${m.id}-sex`, message: `Select Sex for ${label}.` })
        }
        if (m.isPregnant === 'yes') {
          req(`detail-${m.id}-dueDate`, m.dueDate, `Enter the due date for ${label}.`)
        }
        if (m.isApplying === 'yes') {
          if (!m.citizenshipStatus) {
            errors.push({
              fieldId: `detail-${m.id}-citizenship`,
              message: `Select the current Citizenship or Immigration Status for ${label}.`,
            })
          }
          if (m.citizenshipStatus === 'immigrant') {
            req(
              `detail-${m.id}-immDate`,
              m.immigrationStatusDate,
              `Enter the date ${label} received their immigration status.`,
            )
          }
        }
      })
      break
    }

    case 'income': {
      const c = state.sectionC
      if (!c.noEarningsFromWork && c.earnings.length === 0) {
        errors.push({
          fieldId: 'secC-earnings',
          message: 'Add Earnings from Work or check "If no earnings from work, check here".',
        })
      }
      c.earnings.forEach((row, i) => {
        req(`earn-${row.id}-person`, row.personName, `Enter Name of Person for Earnings row ${i + 1}.`)
        req(`earn-${row.id}-source`, row.typeOrSource, `Enter Type of Income/Employer Name for Earnings row ${i + 1}.`)
        req(`earn-${row.id}-amount`, row.amountBeforeTaxes, `Enter How Much (before taxes) for Earnings row ${i + 1}.`)
        req(`earn-${row.id}-freq`, row.frequency, `Select How Often for Earnings row ${i + 1}.`)
      })
      if (!c.noUnearnedIncome && c.unearned.length === 0) {
        errors.push({
          fieldId: 'secC-unearned',
          message: 'Add Unearned Income or check "If no unearned income, check here".',
        })
      }
      c.unearned.forEach((row, i) => {
        req(`unearned-${row.id}-person`, row.personName, `Enter Name of Person for Unearned Income row ${i + 1}.`)
        req(`unearned-${row.id}-source`, row.typeOrSource, `Enter Type of Income/Source for Unearned Income row ${i + 1}.`)
        req(`unearned-${row.id}-amount`, row.amountBeforeTaxes, `Enter How Much (before taxes) for Unearned Income row ${i + 1}.`)
        req(`unearned-${row.id}-freq`, row.frequency, `Select How Often for Unearned Income row ${i + 1}.`)
      })
      if (!c.noContributions && c.contributions.length === 0) {
        errors.push({
          fieldId: 'secC-contributions',
          message: 'Add Contributions or check "If no contributions, check here".',
        })
      }
      if (!c.noOtherIncome && c.otherIncome.length === 0) {
        errors.push({
          fieldId: 'secC-other',
          message: 'Add Other income or check "If none, check here".',
        })
      }
      const totalEntries =
        c.earnings.length + c.unearned.length + c.contributions.length + c.otherIncome.length
      if (totalEntries === 0) {
        req(
          'secC-noIncomeExplain',
          c.noIncomeLivingExplanation,
          'Because no income is listed above, explain how you are living (Question 1).',
        )
      }
      break
    }

    case 'work_school_support': {
      const c = state.sectionC
      if (!c.changedOrStoppedJobLast3Months) {
        errors.push({ fieldId: 'secC-q2', message: 'Answer Question 2 about job changes in the last 3 months.' })
      } else if (c.changedOrStoppedJobLast3Months === 'yes') {
        req('secC-q2-date', c.lastJobDate, 'Enter the date of your last job.')
        req('secC-q2-employer', c.lastJobEmployer, 'Enter the name of your last employer.')
      }
      if (!c.isStudent) {
        errors.push({ fieldId: 'secC-q3', message: 'Answer Question 3 about student status.' })
      } else if (c.isStudent === 'yes') {
        req('secC-q3-name', c.studentName, 'Enter the name of the student.')
      }
      if (!c.paysForCare) {
        errors.push({ fieldId: 'secC-q4', message: 'Answer Question 4 about paying for childcare or disabled adult care.' })
      } else if (c.paysForCare === 'yes') {
        if (c.careExpenses.length === 0) {
          errors.push({ fieldId: 'secC-q4-rows', message: 'Add at least one childcare or disabled adult care entry.' })
        }
        c.careExpenses.forEach((row, i) => {
          req(`care-${row.id}-name`, row.personName, `Enter Child’s/Adult’s Name for care row ${i + 1}.`)
          req(`care-${row.id}-amount`, row.amount, `Enter How Much for care row ${i + 1}.`)
        })
      }
      if (!c.interestedInFamilyPlanningOnly) {
        errors.push({
          fieldId: 'secC-q5',
          message: 'Answer Question 5 about interest in Family Planning Services only.',
        })
      }
      if (!c.paysCourtOrderedSupport) {
        errors.push({ fieldId: 'secC-q6', message: 'Answer Question 6 about court-ordered support.' })
      } else if (c.paysCourtOrderedSupport === 'yes') {
        req('secC-q6-who', c.courtOrderedSupportWho, 'Enter who is required to pay court-ordered support.')
        req('secC-q6-amount', c.courtOrderedSupportAmount, 'Enter how much is required for court-ordered support.')
      }
      break
    }

    case 'health_insurance': {
      const d = state.sectionD
      if (!d.hasMedicare) {
        errors.push({ fieldId: 'secD-q1', message: 'Answer Question 1: Does anyone who is applying have Medicare?' })
      }
      if (!d.hasOtherCommercialInsurance) {
        errors.push({
          fieldId: 'secD-q2',
          message: 'Answer Question 2 about other commercial or long-term care health insurance.',
        })
      } else if (d.hasOtherCommercialInsurance === 'yes') {
        req('secD-q2-insured', d.commercialInsuredName, 'Enter the Name of Insured (primary).')
        req('secD-q2-covered', d.commercialPersonsCovered, 'Enter the Persons Covered.')
      }
      if (!d.jobOffersHealthInsurance) {
        errors.push({ fieldId: 'secD-q3', message: 'Answer Question 3: Does your current job offer health insurance?' })
      }
      break
    }

    case 'housing_and_care': {
      const e = state.sectionE
      const f = state.sectionF
      if (!e.paysWaterSeparately) {
        errors.push({ fieldId: 'secE-water', message: 'Indicate whether you pay for water separately.' })
      } else if (e.paysWaterSeparately === 'yes') {
        req('secE-waterAmount', e.waterAmount, 'Enter how much you pay for water separately.')
        req('secE-waterFreq', e.waterFrequency, 'Select how often you pay for water.')
      }
      if (!e.receivesFreeHousingAsPay) {
        errors.push({ fieldId: 'secE-q3', message: 'Answer Section E Question 3 about free housing as part of your pay.' })
      }
      if (!f.inFacilityOrNursingHome) {
        errors.push({
          fieldId: 'secF-q1',
          message: 'Answer Section F Question 1 about residential treatment facility or nursing home care.',
        })
      }
      if (!f.isBlindDisabledOrChronicallyIll) {
        errors.push({
          fieldId: 'secF-q2',
          message: 'Answer Section F Question 2 about being blind, disabled, or chronically ill.',
        })
      }
      break
    }

    case 'medical_bills_health': {
      const g = state.sectionG
      if (!g.hasRecentMedicalBills) {
        errors.push({ fieldId: 'secG-q1', message: 'Answer Question 1 about medical or prescription bills in the past 3 months.' })
      } else if (g.hasRecentMedicalBills === 'yes') {
        req('secG-q1-name', g.recentBillsName, 'Enter the name of the person with medical bills.')
        req('secG-q1-months', g.recentBillsMonths, 'Enter which month(s) of the previous three months you have bills.')
      }
      if (!g.hasOlderUnpaidMedicalBills) {
        errors.push({ fieldId: 'secG-q2', message: 'Answer Question 2 about unpaid bills older than three months.' })
      }
      if (!g.movedIntoCountyPast3Months) {
        errors.push({ fieldId: 'secG-q3', message: 'Answer Question 3 about moving into this county within the past three months.' })
      } else if (g.movedIntoCountyPast3Months === 'yes') {
        req('secG-q3-who', g.movedWho, 'Enter who moved into this county.')
      }
      if (!g.hasPendingInjuryLawsuit) {
        errors.push({ fieldId: 'secG-q4', message: 'Answer Question 4 about a pending lawsuit due to an injury.' })
      } else if (g.hasPendingInjuryLawsuit === 'yes') {
        req('secG-q4-who', g.lawsuitWho, 'Enter who has a pending lawsuit due to an injury.')
      }
      if (!g.hasWorkersCompOrCausedInjury) {
        errors.push({ fieldId: 'secG-q5', message: 'Answer Question 5 about Workers’ Compensation or injury caused by someone else.' })
      } else if (g.hasWorkersCompOrCausedInjury === 'yes') {
        req('secG-q5-who', g.workersCompWho, 'Enter who has a Workers’ Compensation case or injury caused by someone else.')
      }
      break
    }

    case 'absent_parent_spouse': {
      if (!flags.sectionHExemptNotice) {
        const h = state.sectionH
        if (!h.spouseOrParentDeceased) {
          errors.push({ fieldId: 'secH-q1', message: 'Answer Question 1: Is the spouse or parent of anyone applying deceased?' })
        } else if (h.spouseOrParentDeceased === 'yes') {
          req('secH-q1-name', h.deceasedApplicantName, 'Enter the name of the applicant with a deceased parent or spouse.')
        }
        if (h.spouseOrParentDeceased !== 'yes') {
          if (!h.parentLivesOutsideHome) {
            errors.push({ fieldId: 'secH-q2', message: 'Answer Question 2: Does a parent of any applying child live outside the home?' })
          } else if (h.parentLivesOutsideHome === 'yes' && !h.parentGoodCauseFear && h.absentParents.length === 0) {
            errors.push({
              fieldId: 'secH-q2-details',
              message: 'Add absent parent details or check the Good Cause box if you fear physical or emotional harm.',
            })
          }
        }
        if (!h.marriedToSpouseOutsideHome) {
          errors.push({ fieldId: 'secH-q3', message: 'Answer Question 3: Is anyone applying still married to someone who lives outside the home?' })
        } else if (h.marriedToSpouseOutsideHome === 'yes') {
          req('secH-q3-who', h.marriedApplicantName, 'Enter the name of the person applying who is still married.')
          if (!h.spouseGoodCauseFear) {
            req(
              'secH-q3-spouseName',
              h.absentSpouseName,
              'Enter the legal name of the spouse living outside the home, or check the Good Cause box.',
            )
          }
        }
      }
      break
    }

    case 'health_plan': {
      // Health plan selection is optional (auto-enrolled if left blank per DOH-4220 p. 7)
      break
    }

    case 'supp_applicant_spouse': {
      const s = state.supplementA
      if (s.applicants.length === 0) {
        errors.push({ fieldId: 'suppA-applicants', message: 'List at least one applicant this Supplement is being completed for.' })
      }
      if (!s.isChronicallyIll) {
        errors.push({ fieldId: 'suppA-chronicallyIll', message: 'Answer whether a person named above is chronically ill.' })
      }
      if (!s.isCertifiedBlind) {
        errors.push({ fieldId: 'suppA-certifiedBlind', message: 'Answer whether a person named above is Certified Blind.' })
      }
      if (!s.interestedInMbiWpd) {
        errors.push({ fieldId: 'suppA-mbiWpd', message: 'Answer whether a person named above is interested in applying for the MBI-WPD program.' })
      }
      if (s.applicantInFacility === 'yes') {
        req('suppA-fac-applicant', s.facilityApplicantName, 'Enter the name of the applicant who is in the facility.')
        req('suppA-fac-name', s.facilityName, 'Enter the name of the facility.')
        req('suppA-fac-admitted', s.facilityDateAdmitted, 'Enter the date admitted to the facility.')
      }
      if (s.hasSpouseNotListedAbove === 'yes') {
        req('suppA-spouse-first', s.spouseFirstName, 'Enter the applicant’s spouse legal first name.')
        req('suppA-spouse-last', s.spouseLastName, 'Enter the applicant’s spouse legal last name.')
        if (s.spouseDeceased === 'yes') {
          req('suppA-spouse-dod', s.spouseDateOfDeath, 'Enter the spouse’s date of death.')
        }
      }
      break
    }

    case 'supp_care_services': {
      if (!state.supplementA.careServiceType) {
        errors.push({
          fieldId: 'suppB-careType',
          message: 'Select the care and services you are applying for in Supplement A, Section B.',
        })
      }
      break
    }

    case 'supp_bank_retirement': {
      const s = state.supplementA
      if (!s.noBankAccounts && s.bankAccounts.length === 0) {
        errors.push({
          fieldId: 'suppC1',
          message: 'Add at least one Checking/Savings/Credit Union/CD account or check NONE.',
        })
      }
      if (!s.noRetirementAccounts && s.retirementAccounts.length === 0) {
        errors.push({
          fieldId: 'suppC2',
          message: 'Add at least one Retirement Account or check NONE.',
        })
      }
      break
    }

    case 'supp_investments_insurance': {
      const s = state.supplementA
      if (!s.noInvestments && s.investments.length === 0) {
        errors.push({
          fieldId: 'suppC3',
          message: 'Add at least one Annuity, Stock, Bond, or Mutual Fund or check NONE.',
        })
      }
      if (!s.noLifeInsurance && s.lifeInsurance.length === 0) {
        errors.push({
          fieldId: 'suppC4',
          message: 'Add at least one Life Insurance Policy or check NONE.',
        })
      }
      break
    }

    case 'supp_burial_trusts_vehicles': {
      const s = state.supplementA
      if (!s.noBurialAssets) {
        if (!s.hasPrePaidFuneral || !s.hasBurialPlot || !s.hasBurialBankFund || !s.applicantHasBurialLifeInsurance || !s.spouseHasBurialLifeInsurance) {
          errors.push({
            fieldId: 'suppC5',
            message: 'Answer all Burial Assets questions (a–e) or check NONE for Section C.5.',
          })
        }
      }
      if (!s.noTrusts && s.trusts.length === 0) {
        errors.push({ fieldId: 'suppC6', message: 'Add at least one Trust Account or check NONE.' })
      }
      if (!s.noVehicles && s.vehicles.length === 0) {
        errors.push({ fieldId: 'suppC7', message: 'Add at least one Vehicle or check NONE.' })
      }
      if (!s.noOtherResources && s.otherResources.length === 0) {
        errors.push({ fieldId: 'suppC8', message: 'Add any Other Resources or check NONE.' })
      }
      break
    }

    case 'supp_home_property': {
      const s = state.supplementA
      if (!s.ownsHomeOrLifeEstate) {
        errors.push({
          fieldId: 'suppD-q1',
          message: 'Answer Section D Question 1: Do you and/or your spouse own or have a legal interest in your home, including a life estate?',
        })
      } else if (s.ownsHomeOrLifeEstate === 'yes') {
        req('suppD-equity', s.homeEquityValue, 'Enter the equity value in your home.')
      }
      if (!s.ownsOtherRealProperty) {
        errors.push({
          fieldId: 'suppE-q1',
          message: 'Answer Section E: Do you and/or your spouse own or have a legal interest in any other real property?',
        })
      } else if (s.ownsOtherRealProperty === 'yes' && s.otherRealProperties.length === 0) {
        errors.push({
          fieldId: 'suppE-rows',
          message: 'Add at least one other real property entry.',
        })
      }
      break
    }

    case 'supp_asset_transfers': {
      const s = state.supplementA
      if (!s.transferredAssets60Months) errors.push({ fieldId: 'suppF-1a', message: 'Answer Section F Question 1a.' })
      if (!s.trustTransfer60Months) errors.push({ fieldId: 'suppF-1b', message: 'Answer Section F Question 1b.' })
      if ((s.transferredAssets60Months === 'yes' || s.trustTransfer60Months === 'yes') && s.assetTransfers.length === 0) {
        errors.push({ fieldId: 'suppF-transfers', message: 'Explain at least one asset transfer in the table below.' })
      }
      if (!s.inProcessOfSellingProperty) errors.push({ fieldId: 'suppF-1c', message: 'Answer Section F Question 1c.' })
      if (!s.changedDeedOrLifeEstate60Months) errors.push({ fieldId: 'suppF-1d', message: 'Answer Section F Question 1d.' })
      if (s.changedDeedOrLifeEstate60Months === 'yes') req('suppF-1d-when', s.changedDeedWhen, 'Enter when the deed or ownership changed.')
      if (!s.purchasedMortgageOrNote60Months) errors.push({ fieldId: 'suppF-1f', message: 'Answer Section F Question 1f.' })
      if (s.purchasedMortgageOrNote60Months === 'yes') req('suppF-1f-when', s.purchasedMortgageWhen, 'Enter when the mortgage, loan, or promissory note was purchased.')
      if (!s.purchasedOrChangedAnnuity60Months) errors.push({ fieldId: 'suppF-1g', message: 'Answer Section F Question 1g.' })
      if (s.purchasedOrChangedAnnuity60Months === 'yes') req('suppF-1g-when', s.purchasedAnnuityWhen, 'Enter when the annuity was purchased or changed.')
      if (!s.gaveFacilityDeposit) errors.push({ fieldId: 'suppF-2', message: 'Answer Section F Question 2 about facility deposits.' })
      break
    }

    case 'supp_tax_returns': {
      if (!state.supplementA.filedUsTaxReturnsLast4Years) {
        errors.push({
          fieldId: 'suppG-tax',
          message: 'Answer Section G: Did you and/or your spouse file U.S. income tax returns in the last four years?',
        })
      }
      break
    }

    case 'supporting_documents': {
      const reqs = deriveEvidenceRequirements(state, slateMeta)
      const missing = reqs.filter((r) => r.requiredForSubmission && r.status === 'needed')
      if (missing.length > 0) {
        errors.push({
          fieldId: `doc-${missing[0].id}`,
          message: `Select a demo file (or connect Slate where supported) for ${missing.length} remaining supporting document${missing.length === 1 ? '' : 's'}.`,
        })
      }
      break
    }

    case 'review': {
      break
    }

    case 'sign_and_submit': {
      const j = state.sectionJ
      if (!j.readTermsAndRights) {
        errors.push({
          fieldId: 'secJ-terms',
          message: 'Confirm that you have read and understand the Terms, Rights and Responsibilities.',
        })
      }
      j.adultSignatures.forEach((sig) => {
        req(`sig-${sig.id}-name`, sig.signatureName, `Enter the signature for ${sig.signerLabel}.`)
        req(`sig-${sig.id}-date`, sig.dateSigned, `Enter the date signed for ${sig.signerLabel}.`)
      })
      if (flags.needsSupplementA) {
        if (!j.suppCertificationAgreed) {
          errors.push({
            fieldId: 'suppI-cert',
            message: 'Confirm the Supplement A Certification and Authorization.',
          })
        }
        req('suppI-appSig', j.suppApplicantSignature, 'Enter the Supplement A signature of applicant or representative.')
        req('suppI-appDate', j.suppApplicantDate, 'Enter the Supplement A date signed.')
        if (flags.requiresSpouseSupplementSignature) {
          req(
            'suppI-spouseSig',
            j.suppSpouseSignature,
            'Enter the Supplement A signature of applicant’s spouse (both spouses must sign when spouse resources apply).',
          )
          req('suppI-spouseDate', j.suppSpouseDate, 'Enter the date signed by the applicant’s spouse.')
        }
      }
      break
    }
  }

  return errors
}

function parseFullName(fullName: string): { first: string; middleInitial: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { first: '', middleInitial: '', last: '' }
  if (parts.length === 1) return { first: parts[0], middleInitial: '', last: '' }
  if (parts.length === 2) return { first: parts[0], middleInitial: '', last: parts[1] }
  return {
    first: parts[0],
    middleInitial: parts[1].charAt(0),
    last: parts.slice(2).join(' '),
  }
}

function fillFictionalFamilyAnswers(state: MedicaidFormState) {
  const demo = buildDemoScenario('standard_family')
  state.sectionA.primaryPhone ||= demo.sectionA.primaryPhone
  state.sectionA.homeCounty ||= demo.sectionA.homeCounty
  state.anyoneInHouseholdVeteran ||= demo.anyoneInHouseholdVeteran

  for (const member of state.householdMembers) {
    const sample = demo.householdMembers.find((person) => person.fullLegalName === member.fullLegalName)
    if (!sample) continue
    member.birthCity ||= sample.birthCity
    member.birthState ||= sample.birthState
    member.birthCountry ||= sample.birthCountry
    member.dateOfBirth ||= sample.dateOfBirth
    member.sex ||= sample.sex
    member.genderIdentity ||= sample.genderIdentity
    member.isPregnant ||= sample.isPregnant
    member.isParentOfApplyingChild ||= sample.isParentOfApplyingChild
    member.citizenshipStatus ||= sample.citizenshipStatus
    member.receivedIhsService ||= sample.receivedIhsService

    const plan = demo.sectionI.choices[sample.id]
    state.sectionI.choices[member.id] ??= { ...plan, memberId: member.id }
    if (sample.id !== 'member_1') {
      state.documentUploads[`identity_${member.id}`] ??= demo.documentUploads[`identity_${sample.id}`]
    }
  }

  const c = state.sectionC
  if (c.unearned.length === 0) c.noUnearnedIncome = true
  if (c.contributions.length === 0) c.noContributions = true
  if (c.otherIncome.length === 0) c.noOtherIncome = true
  c.changedOrStoppedJobLast3Months ||= demo.sectionC.changedOrStoppedJobLast3Months
  c.isStudent ||= demo.sectionC.isStudent
  if (!c.paysForCare && c.careExpenses.length === 0) {
    c.paysForCare = demo.sectionC.paysForCare
    c.careExpenses = demo.sectionC.careExpenses
    state.documentUploads.dependent_care ??= demo.documentUploads.dependent_care
  }
  c.interestedInFamilyPlanningOnly ||= demo.sectionC.interestedInFamilyPlanningOnly
  c.paysCourtOrderedSupport ||= demo.sectionC.paysCourtOrderedSupport

  const d = state.sectionD
  d.hasMedicare ||= demo.sectionD.hasMedicare
  d.hasOtherCommercialInsurance ||= demo.sectionD.hasOtherCommercialInsurance
  d.jobOffersHealthInsurance ||= demo.sectionD.jobOffersHealthInsurance

  const e = state.sectionE
  e.monthlyHousingPayment ||= demo.sectionE.monthlyHousingPayment
  e.paysWaterSeparately ||= demo.sectionE.paysWaterSeparately
  e.receivesFreeHousingAsPay ||= demo.sectionE.receivesFreeHousingAsPay
  state.sectionF.inFacilityOrNursingHome ||= demo.sectionF.inFacilityOrNursingHome
  state.sectionF.isBlindDisabledOrChronicallyIll ||= demo.sectionF.isBlindDisabledOrChronicallyIll

  const g = state.sectionG
  g.hasRecentMedicalBills ||= demo.sectionG.hasRecentMedicalBills
  g.hasOlderUnpaidMedicalBills ||= demo.sectionG.hasOlderUnpaidMedicalBills
  g.movedIntoCountyPast3Months ||= demo.sectionG.movedIntoCountyPast3Months
  g.hasPendingInjuryLawsuit ||= demo.sectionG.hasPendingInjuryLawsuit
  g.hasWorkersCompOrCausedInjury ||= demo.sectionG.hasWorkersCompOrCausedInjury

  const h = state.sectionH
  h.spouseOrParentDeceased ||= demo.sectionH.spouseOrParentDeceased
  if (h.spouseOrParentDeceased === 'no' && !h.parentLivesOutsideHome) {
    h.parentLivesOutsideHome = demo.sectionH.parentLivesOutsideHome
    h.parentGoodCauseFear = demo.sectionH.parentGoodCauseFear
  }
  h.marriedToSpouseOutsideHome ||= demo.sectionH.marriedToSpouseOutsideHome
}

/**
 * Field-by-field Slate verification mapping.
 * Preserves unrelated manual entries and drops only fields owned by scopes
 * that were previously shared and removed on reconnect.
 */
export function applySlateDataToMedicaid(
  prevState: MedicaidFormState,
  prevMeta: SlateMeta,
  nextData: AgencyData,
  demoProfile?: 'standard_family',
): { nextState: MedicaidFormState; nextMeta: SlateMeta } {
  const nextMeta: SlateMeta = {}
  for (const [scope, rec] of Object.entries(nextData) as [keyof SlateMeta, Record<string, unknown>][]) {
    nextMeta[scope] = { by: String(rec._verified_by), at: String(rec._verified_at) }
  }

  let next = structuredClone(prevState)

  // Drop previously Slate-filled values for scopes no longer shared on reconnect
  if (prevMeta.identity && !nextMeta.identity) {
    next.sectionA.firstName = ''
    next.sectionA.middleInitial = ''
    next.sectionA.lastName = ''
    if (next.householdMembers[0]) {
      next.householdMembers[0].fullLegalName = ''
      next.householdMembers[0].dateOfBirth = ''
      next.householdMembers[0].ssnLast4Verified = undefined
    }
  }
  if (prevMeta.residency && !nextMeta.residency) {
    next.sectionA.homeStreet = ''
    next.sectionA.homeApt = ''
    next.sectionA.homeCity = ''
    next.sectionA.homeState = 'CO'
    next.sectionA.homeZip = ''
  }
  if (prevMeta.household && !nextMeta.household) {
    next.householdMembers = next.householdMembers.filter((m, idx) => idx === 0 || !m.fromSlate)
  }
  if (prevMeta.income && !nextMeta.income) {
    next.sectionC.earnings = next.sectionC.earnings.filter((row) => !row.fromSlate)
  }

  // Apply Identity scope (legal name, DOB, SSN last-4 badge only — never fabricates full 9-digit SSN)
  if (nextData.identity) {
    const fullName = String(nextData.identity.full_name ?? '')
    const parsed = parseFullName(fullName)
    next.sectionA.firstName = parsed.first
    next.sectionA.middleInitial = parsed.middleInitial
    next.sectionA.lastName = parsed.last
    if (!next.householdMembers[0]) {
      next.householdMembers = [createEmptyMember({ id: 'member_1', relationshipToBox1: 'SELF' })]
    }
    next.householdMembers[0].fullLegalName = fullName
    next.householdMembers[0].dateOfBirth = String(nextData.identity.date_of_birth ?? '')
    next.householdMembers[0].ssnLast4Verified = String(nextData.identity.ssn_last4 ?? '')
  }

  // Apply Residency scope (home address)
  if (nextData.residency) {
    next.sectionA.isHomeless = false
    next.sectionA.homeStreet = String(nextData.residency.street ?? '')
    next.sectionA.homeCity = String(nextData.residency.city ?? '')
    next.sectionA.homeState = String(nextData.residency.state ?? 'CO')
    next.sectionA.homeZip = String(nextData.residency.zip ?? '')
  }

  // Apply Household scope (names and relationships only — preserves manually entered demographics)
  if (nextData.household && Array.isArray(nextData.household.members)) {
    const rawMembers = nextData.household.members as { name: string; relationship: string; age?: number }[]
    const existingByName = new Map(
      next.householdMembers.map((m) => [m.fullLegalName.trim().toLowerCase(), m]),
    )
    const manualExtras = next.householdMembers.filter(
      (m, idx) =>
        idx > 0 &&
        !m.fromSlate &&
        !rawMembers.some((rm) => rm.name.trim().toLowerCase() === m.fullLegalName.trim().toLowerCase()),
    )

    const mapped = rawMembers.map((rm, idx) => {
      const existing =
        idx === 0 ? next.householdMembers[0] : existingByName.get(rm.name.trim().toLowerCase())
      if (existing) {
        return {
          ...existing,
          fullLegalName: idx === 0 && existing.fullLegalName ? existing.fullLegalName : rm.name,
          relationshipToBox1: idx === 0 ? 'SELF' : rm.relationship,
          fromSlate: idx > 0 ? true : existing.fromSlate,
        }
      }
      return createEmptyMember({
        id: idx === 0 ? 'member_1' : nextRowId('member'),
        fullLegalName: rm.name,
        relationshipToBox1: idx === 0 ? 'SELF' : rm.relationship,
        isApplying: 'yes',
        fromSlate: true,
      })
    })

    next.householdMembers = [...mapped, ...manualExtras]
  }

  // Apply Income scope (adds/updates verified payroll row without erasing manual rows)
  if (nextData.income && typeof nextData.income.monthly_gross === 'number') {
    const applicantName =
      next.householdMembers[0]?.fullLegalName ||
      [next.sectionA.firstName, next.sectionA.lastName].filter(Boolean).join(' ') ||
      'Primary applicant'
    const verifiedRow = {
      id: 'slate_income_1',
      personName: applicantName,
      typeOrSource: 'Verified Payroll Wages (Slate)',
      amountBeforeTaxes: nextData.income.monthly_gross.toFixed(2),
      frequency: 'monthly' as const,
      fromSlate: true,
    }
    const manualRows = next.sectionC.earnings.filter((r) => !r.fromSlate)
    next.sectionC.noEarningsFromWork = false
    next.sectionC.earnings = [verifiedRow, ...manualRows]
  }

  if (demoProfile === 'standard_family') fillFictionalFamilyAnswers(next)

  next = syncDerivedCollections(next)
  return { nextState: next, nextMeta }
}

/**
 * Strips inactive sections & inactive answers so only applicable data is submitted
 * and hashed for signature verification.
 */
export function buildSubmissionPayload(state: MedicaidFormState, slateMeta: SlateMeta) {
  const flags = computeRouteFlags(state)
  const evidence = deriveEvidenceRequirements(state, slateMeta)

  const activeSupplementA = flags.needsSupplementA
    ? {
        sectionA: {
          applicants: state.supplementA.applicants,
          isChronicallyIll: state.supplementA.isChronicallyIll,
          isCertifiedBlind: state.supplementA.isCertifiedBlind,
          interestedInMbiWpd: state.supplementA.interestedInMbiWpd,
          applicantInFacility: state.supplementA.applicantInFacility,
          ...(state.supplementA.applicantInFacility === 'yes'
            ? {
                facilityApplicantName: state.supplementA.facilityApplicantName,
                facilityName: state.supplementA.facilityName,
                facilityDateAdmitted: state.supplementA.facilityDateAdmitted,
                facilityPhone: state.supplementA.facilityPhone,
                facilityStreet: state.supplementA.facilityStreet,
                facilityCity: state.supplementA.facilityCity,
                facilityState: state.supplementA.facilityState,
                facilityZip: state.supplementA.facilityZip,
                previousAddress: state.supplementA.previousAddress,
                previousCity: state.supplementA.previousCity,
                previousState: state.supplementA.previousState,
                previousZip: state.supplementA.previousZip,
                secondPreviousAddress: state.supplementA.secondPreviousAddress,
                secondPreviousCity: state.supplementA.secondPreviousCity,
                secondPreviousState: state.supplementA.secondPreviousState,
                secondPreviousZip: state.supplementA.secondPreviousZip,
              }
            : {}),
          hasSpouseNotListedAbove: state.supplementA.hasSpouseNotListedAbove,
          ...(state.supplementA.hasSpouseNotListedAbove === 'yes'
            ? {
                spouseLastName: state.supplementA.spouseLastName,
                spouseFirstName: state.supplementA.spouseFirstName,
                spouseMiddleInitial: state.supplementA.spouseMiddleInitial,
                spouseMaidenOrOtherName: state.supplementA.spouseMaidenOrOtherName,
                spouseSsn: state.supplementA.spouseSsn,
                spouseDob: state.supplementA.spouseDob,
                spouseStreet: state.supplementA.spouseStreet,
                spouseCity: state.supplementA.spouseCity,
                spouseState: state.supplementA.spouseState,
                spouseZip: state.supplementA.spouseZip,
                spouseInFacility: state.supplementA.spouseInFacility,
                spouseDeceased: state.supplementA.spouseDeceased,
                spouseDateOfDeath: state.supplementA.spouseDateOfDeath,
              }
            : {}),
        },
        sectionB: {
          careServiceType: state.supplementA.careServiceType,
        },
        sectionC: {
          noBankAccounts: state.supplementA.noBankAccounts,
          bankAccounts: state.supplementA.noBankAccounts ? [] : state.supplementA.bankAccounts,
          noRetirementAccounts: state.supplementA.noRetirementAccounts,
          retirementAccounts: state.supplementA.noRetirementAccounts
            ? []
            : state.supplementA.retirementAccounts,
          noInvestments: state.supplementA.noInvestments,
          investments: state.supplementA.noInvestments ? [] : state.supplementA.investments,
          noLifeInsurance: state.supplementA.noLifeInsurance,
          lifeInsurance: state.supplementA.noLifeInsurance ? [] : state.supplementA.lifeInsurance,
          noBurialAssets: state.supplementA.noBurialAssets,
          ...(state.supplementA.noBurialAssets
            ? {}
            : {
                hasPrePaidFuneral: state.supplementA.hasPrePaidFuneral,
                hasBurialPlot: state.supplementA.hasBurialPlot,
                hasBurialBankFund: state.supplementA.hasBurialBankFund,
                burialBankAccounts: state.supplementA.burialBankAccounts,
                applicantHasBurialLifeInsurance: state.supplementA.applicantHasBurialLifeInsurance,
                applicantBurialPolicyNumber: state.supplementA.applicantBurialPolicyNumber,
                applicantBurialFullCashValue: state.supplementA.applicantBurialFullCashValue,
                spouseHasBurialLifeInsurance: state.supplementA.spouseHasBurialLifeInsurance,
                spouseBurialPolicyNumber: state.supplementA.spouseBurialPolicyNumber,
                spouseBurialFullCashValue: state.supplementA.spouseBurialFullCashValue,
              }),
          noTrusts: state.supplementA.noTrusts,
          trusts: state.supplementA.noTrusts ? [] : state.supplementA.trusts,
          noVehicles: state.supplementA.noVehicles,
          vehicles: state.supplementA.noVehicles ? [] : state.supplementA.vehicles,
          noOtherResources: state.supplementA.noOtherResources,
          otherResources: state.supplementA.noOtherResources
            ? []
            : state.supplementA.otherResources,
          ...(flags.needsNursingHomeSections
            ? {
                closedAccountExplanation: state.supplementA.closedAccountExplanation,
                transactionsOver2000Explanation: state.supplementA.transactionsOver2000Explanation,
              }
            : {}),
        },
        sectionD: {
          ownsHomeOrLifeEstate: state.supplementA.ownsHomeOrLifeEstate,
          ...(state.supplementA.ownsHomeOrLifeEstate === 'yes'
            ? {
                intendsToReturnHome: state.supplementA.intendsToReturnHome,
                anyoneLivingInHome: state.supplementA.anyoneLivingInHome,
                whoLivingInHome: state.supplementA.whoLivingInHome,
                homeOccupantRelationship: state.supplementA.homeOccupantRelationship,
                childInHomeDisabled: state.supplementA.childInHomeDisabled,
                hasLegalImpedimentToSell: state.supplementA.hasLegalImpedimentToSell,
                homeEquityValue: state.supplementA.homeEquityValue,
              }
            : {}),
        },
        sectionE: {
          ownsOtherRealProperty: state.supplementA.ownsOtherRealProperty,
          ...(state.supplementA.ownsOtherRealProperty === 'yes'
            ? {
                otherPropertyCategories: state.supplementA.otherPropertyCategories,
                otherRealProperties: state.supplementA.otherRealProperties,
              }
            : {}),
        },
        ...(flags.needsNursingHomeSections
          ? {
              sectionF: {
                transferredAssets60Months: state.supplementA.transferredAssets60Months,
                trustTransfer60Months: state.supplementA.trustTransfer60Months,
                assetTransfers: state.supplementA.assetTransfers,
                inProcessOfSellingProperty: state.supplementA.inProcessOfSellingProperty,
                changedDeedOrLifeEstate60Months: state.supplementA.changedDeedOrLifeEstate60Months,
                changedDeedWhen: state.supplementA.changedDeedWhen,
                livedInLifeEstateHomeOneYear: state.supplementA.livedInLifeEstateHomeOneYear,
                purchasedMortgageOrNote60Months: state.supplementA.purchasedMortgageOrNote60Months,
                purchasedMortgageWhen: state.supplementA.purchasedMortgageWhen,
                purchasedOrChangedAnnuity60Months: state.supplementA.purchasedOrChangedAnnuity60Months,
                purchasedAnnuityWhen: state.supplementA.purchasedAnnuityWhen,
                gaveFacilityDeposit: state.supplementA.gaveFacilityDeposit,
              },
              sectionG: {
                filedUsTaxReturnsLast4Years: state.supplementA.filedUsTaxReturnsLast4Years,
              },
            }
          : {}),
      }
    : null

  return {
    schema_version: MEDICAID_SCHEMA_VERSION,
    route: {
      msp_only: flags.mspOnly,
      supplement_a_included: flags.needsSupplementA,
      nursing_home_included: flags.needsNursingHomeSections,
      active_steps: getActiveSteps(state).map((s) => s.id),
    },
    sectionA: state.sectionA,
    sectionB: {
      householdMembers: state.householdMembers,
      anyoneInHouseholdVeteran: state.anyoneInHouseholdVeteran,
      veteranName: state.anyoneInHouseholdVeteran === 'yes' ? state.veteranName : '',
    },
    sectionC: state.sectionC,
    sectionD: state.sectionD,
    sectionE: flags.skipHousingAndCare ? null : state.sectionE,
    sectionF: flags.skipHousingAndCare ? null : state.sectionF,
    sectionG: state.sectionG,
    sectionH: flags.skipAbsentParentSpouse ? null : state.sectionH,
    sectionI: flags.skipHealthPlan
      ? null
      : {
          aianOptOutOfHealthPlan: state.sectionI.aianOptOutOfHealthPlan,
          choices: Object.fromEntries(
            getApplyingMembers(state)
              .map((m) => [m.id, state.sectionI.choices[m.id]])
              .filter(([, choice]) => Boolean(choice)),
          ),
        },
    supplementA: activeSupplementA,
    documents: evidence.map((e) => ({
      id: e.id,
      title: e.title,
      status: e.status,
      fileName: e.uploadedFileName ?? null,
      verifiedBy: e.verifiedBy ?? null,
    })),
    sectionJ: {
      readTermsAndRights: state.sectionJ.readTermsAndRights,
      adultSignatures: state.sectionJ.adultSignatures,
      ...(flags.needsSupplementA
        ? {
            suppCertificationAgreed: state.sectionJ.suppCertificationAgreed,
            suppApplicantSignature: state.sectionJ.suppApplicantSignature,
            suppApplicantDate: state.sectionJ.suppApplicantDate,
            suppSpouseSignature: flags.requiresSpouseSupplementSignature
              ? state.sectionJ.suppSpouseSignature
              : '',
            suppSpouseDate: flags.requiresSpouseSupplementSignature
              ? state.sectionJ.suppSpouseDate
              : '',
          }
        : {}),
    },
  }
}
