import type { ScopeId } from '../../api.ts'

export const MEDICAID_SCHEMA_VERSION = 'doh-4220-v1' as const

export type YesNo = '' | 'yes' | 'no'
export type PhoneType = 'home' | 'cell' | 'work' | 'other'
export type AlternativeNoticeFormat = '' | 'large_print' | 'data_cd' | 'audio_cd' | 'braille'
export type SexOption = '' | 'male' | 'female' | 'x'
export type GenderIdentityOption =
  | ''
  | 'male'
  | 'female'
  | 'non_binary'
  | 'x'
  | 'transgender'
  | 'different'
export type PublicCoverageType = 'child_health_plus' | 'medicaid' | 'family_health_plus'
export type CitizenshipStatus = '' | 'us_citizen' | 'immigrant' | 'non_immigrant' | 'none'
export type RaceCode = 'B' | 'I' | 'W' | 'U' | 'A' | 'P'
export type PayFrequency =
  | ''
  | 'weekly'
  | 'every_two_weeks'
  | 'twice_a_month'
  | 'monthly'
  | 'yearly'
  | 'other'
export type WaterFrequency = '' | 'every_month' | 'twice_a_year' | 'quarterly' | 'once_a_year'
export type CareServiceType = '' | 'general_medicaid' | 'community_ltc' | 'nursing_home'
export type OwnershipType = '' | 'individual' | 'joint_tenancy' | 'life_estate'
export type PropertyCategory =
  | 'rental_property'
  | 'vacation_property'
  | 'time_share'
  | 'vacant_land'
  | 'other_property_rights'

export type StepId =
  | 'about_you'
  | 'household_roster'
  | 'household_details'
  | 'income'
  | 'work_school_support'
  | 'health_insurance'
  | 'housing_and_care'
  | 'medical_bills_health'
  | 'absent_parent_spouse'
  | 'health_plan'
  | 'supp_applicant_spouse'
  | 'supp_care_services'
  | 'supp_bank_retirement'
  | 'supp_investments_insurance'
  | 'supp_burial_trusts_vehicles'
  | 'supp_home_property'
  | 'supp_asset_transfers'
  | 'supp_tax_returns'
  | 'supporting_documents'
  | 'review'
  | 'sign_and_submit'

export interface StepDefinition {
  id: StepId
  title: string
  shortTitle: string
  sourceRef: string
  isSupplementA?: boolean
  isNursingHomeOnly?: boolean
}

export interface StepValidationError {
  fieldId: string
  message: string
}

export interface ContactPerson {
  name: string
  street: string
  apt: string
  city: string
  state: string
  zip: string
  phone: string
  phoneType: PhoneType
  canApplyOrRenew: boolean
  canDiscussCase: boolean
  canReceiveNotices: boolean
}

export interface SectionAState {
  firstName: string
  middleInitial: string
  lastName: string
  primaryPhone: string
  primaryPhoneType: PhoneType
  anotherPhone: string
  anotherPhoneType: PhoneType
  languageSpeak: string
  languageRead: string
  homeStreet: string
  homeApt: string
  homeCity: string
  homeState: string
  homeZip: string
  homeCounty: string
  isHomeless: boolean
  mailingDifferent: boolean
  mailingStreet: string
  mailingApt: string
  mailingCity: string
  mailingState: string
  mailingZip: string
  hasContactPerson: boolean
  contactPerson: ContactPerson
  alternativeNoticeFormat: AlternativeNoticeFormat
}

export interface HouseholdMember {
  id: string
  fullLegalName: string
  birthNameBeforeMarriage: string
  birthCity: string
  birthState: string
  birthCountry: string
  dateOfBirth: string
  sex: SexOption
  genderIdentity: GenderIdentityOption
  genderIdentityDescription: string
  isApplying: YesNo
  isPregnant: YesNo
  dueDate: string
  isParentOfApplyingChild: YesNo
  relationshipToBox1: string
  publicCoverageHistory: PublicCoverageType[]
  benefitCardId: string
  ssn: string
  ssnLast4Verified?: string
  citizenshipStatus: CitizenshipStatus
  immigrationStatusDate: string
  raceCodes: RaceCode[]
  aapiSubgroup: string
  isHispanicOrLatino: boolean
  receivedIhsService: YesNo
  fromSlate?: boolean
}

export interface IncomeEntry {
  id: string
  personName: string
  typeOrSource: string
  amountBeforeTaxes: string
  frequency: PayFrequency
  fromSlate?: boolean
}

export interface DependentCareEntry {
  id: string
  personName: string
  amount: string
  frequency: PayFrequency
}

export interface SectionCState {
  isSelfEmployed: boolean
  noEarningsFromWork: boolean
  earnings: IncomeEntry[]
  noUnearnedIncome: boolean
  unearned: IncomeEntry[]
  noContributions: boolean
  contributions: IncomeEntry[]
  noOtherIncome: boolean
  otherIncome: IncomeEntry[]
  adultsWithoutIncome: string
  noIncomeLivingExplanation: string
  changedOrStoppedJobLast3Months: YesNo
  lastJobDate: string
  lastJobEmployer: string
  isStudent: YesNo
  studentAttendance: '' | 'full_time' | 'part_time'
  studentLevel: '' | 'undergraduate' | 'graduate'
  studentName: string
  paysForCare: YesNo
  careExpenses: DependentCareEntry[]
  interestedInFamilyPlanningOnly: YesNo
  paysCourtOrderedSupport: YesNo
  courtOrderedSupportWho: string
  courtOrderedSupportAmount: string
}

export interface SectionDState {
  hasMedicare: YesNo
  applyingForMspOnly: boolean
  hasOtherCommercialInsurance: YesNo
  commercialInsuredName: string
  commercialPersonsCovered: string
  commercialPolicyCost: string
  commercialEndDate: string
  jobOffersHealthInsurance: YesNo
}

export interface SectionEState {
  monthlyHousingPayment: string
  paysWaterSeparately: YesNo
  waterAmount: string
  waterFrequency: WaterFrequency
  receivesFreeHousingAsPay: YesNo
}

export interface SectionFState {
  inFacilityOrNursingHome: YesNo
  isBlindDisabledOrChronicallyIll: YesNo
}

export interface SectionGState {
  hasRecentMedicalBills: YesNo
  recentBillsName: string
  recentBillsMonths: string
  recentBillsPaidSeekingReimbursement: boolean
  hasOlderUnpaidMedicalBills: YesNo
  movedIntoCountyPast3Months: YesNo
  movedWho: string
  movedFromState: string
  movedFromCounty: string
  hasPendingInjuryLawsuit: YesNo
  lawsuitWho: string
  hasWorkersCompOrCausedInjury: YesNo
  workersCompWho: string
}

export interface AbsentParentEntry {
  id: string
  childName: string
  parentName: string
  street: string
  cityState: string
  dateOfBirth: string
  ssn: string
}

export interface SectionHState {
  spouseOrParentDeceased: YesNo
  deceasedApplicantName: string
  parentLivesOutsideHome: YesNo
  parentGoodCauseFear: boolean
  absentParents: AbsentParentEntry[]
  marriedToSpouseOutsideHome: YesNo
  marriedApplicantName: string
  spouseGoodCauseFear: boolean
  absentSpouseName: string
  absentSpouseStreet: string
  absentSpouseCityState: string
  absentSpouseDob: string
  absentSpouseSsn: string
}

export interface HealthPlanChoice {
  memberId: string
  planName: string
  preferredDoctorOrClinic: string
  isCurrentProvider: boolean
  obgyn: string
}

export interface SectionIState {
  aianOptOutOfHealthPlan: boolean
  choices: Record<string, HealthPlanChoice>
}

export interface SuppApplicantRow {
  id: string
  memberId?: string
  legalLastName: string
  legalFirstName: string
  middleInitial: string
  maritalStatus: string
  ssn: string
  dateOfBirth: string
  dateOfDeath: string
}

export interface BankAccountRow {
  id: string
  bankName: string
  accountNumber: string
  owners: string
  currentBalance: string
  dateClosed: string
  balanceAtClosing: string
}

export interface RetirementAccountRow {
  id: string
  institutionName: string
  accountNumber: string
  owners: string
  inPayOut: YesNo
  currentBalance: string
  dateClosed: string
  balanceAtClosing: string
}

export interface InvestmentRow {
  id: string
  institutionName: string
  accountNumber: string
  owners: string
  datePurchased: string
  currentValue: string
  dateClosedOrSold: string
  valueAtClosing: string
}

export interface LifeInsuranceRow {
  id: string
  companyName: string
  policyNumber: string
  owners: string
  cashValue: string
  faceValue: string
  dateCancelled: string
  cashOutValue: string
}

export interface BurialBankRow {
  id: string
  bankAndAccount: string
  owners: string
  value: string
}

export interface TrustRow {
  id: string
  trustName: string
  grantor: string
  trustees: string
  assets: string
  beneficiary: string
  income: string
}

export interface VehicleRow {
  id: string
  owners: string
  yearMakeModel: string
  fairMarketValue: string
  amountOwed: string
  inUse: YesNo
  dateSold: string
}

export interface OtherResourceRow {
  id: string
  resourceType: string
  owners: string
  value: string
}

export interface OtherRealPropertyRow {
  id: string
  ownerNameAndAddress: string
  propertyAddress: string
  ownershipType: OwnershipType
  equityValue: string
}

export interface AssetTransferRow {
  id: string
  assetDescription: string
  dateOfTransfer: string
  transferredToWhom: string
  amount: string
}

export interface SupplementAState {
  // Section A (pp. 1-2)
  applicants: SuppApplicantRow[]
  isChronicallyIll: YesNo
  isCertifiedBlind: YesNo
  interestedInMbiWpd: YesNo
  applicantInFacility: YesNo
  facilityApplicantName: string
  facilityName: string
  facilityDateAdmitted: string
  facilityPhone: string
  facilityStreet: string
  facilityCity: string
  facilityState: string
  facilityZip: string
  previousAddress: string
  previousCity: string
  previousState: string
  previousZip: string
  secondPreviousAddress: string
  secondPreviousCity: string
  secondPreviousState: string
  secondPreviousZip: string
  hasSpouseNotListedAbove: YesNo
  spouseLastName: string
  spouseFirstName: string
  spouseMiddleInitial: string
  spouseMaidenOrOtherName: string
  spouseSsn: string
  spouseDob: string
  spouseStreet: string
  spouseCity: string
  spouseState: string
  spouseZip: string
  spouseInFacility: YesNo
  spouseFacilityName: string
  spouseFacilityDateAdmitted: string
  spouseFacilityPhone: string
  spouseFacilityStreet: string
  spouseFacilityCity: string
  spouseFacilityState: string
  spouseFacilityZip: string
  spouseDeceased: YesNo
  spouseDateOfDeath: string

  // Section B (p. 3)
  careServiceType: CareServiceType

  // Section C (pp. 4-6)
  closedAccountExplanation: string
  transactionsOver2000Explanation: string
  noBankAccounts: boolean
  bankAccounts: BankAccountRow[]
  noRetirementAccounts: boolean
  retirementAccounts: RetirementAccountRow[]
  noInvestments: boolean
  investments: InvestmentRow[]
  noLifeInsurance: boolean
  lifeInsurance: LifeInsuranceRow[]
  noBurialAssets: boolean
  hasPrePaidFuneral: YesNo
  hasBurialPlot: YesNo
  hasBurialBankFund: YesNo
  burialBankAccounts: BurialBankRow[]
  applicantHasBurialLifeInsurance: YesNo
  applicantBurialPolicyNumber: string
  applicantBurialFullCashValue: YesNo
  spouseHasBurialLifeInsurance: YesNo
  spouseBurialPolicyNumber: string
  spouseBurialFullCashValue: YesNo
  noTrusts: boolean
  trusts: TrustRow[]
  noVehicles: boolean
  vehicles: VehicleRow[]
  noOtherResources: boolean
  otherResources: OtherResourceRow[]

  // Section D (p. 6)
  ownsHomeOrLifeEstate: YesNo
  intendsToReturnHome: YesNo
  anyoneLivingInHome: YesNo
  whoLivingInHome: string
  homeOccupantRelationship: string
  childInHomeDisabled: YesNo
  hasLegalImpedimentToSell: boolean
  homeEquityValue: string

  // Section E (p. 6)
  ownsOtherRealProperty: YesNo
  otherPropertyCategories: PropertyCategory[]
  otherRealProperties: OtherRealPropertyRow[]

  // Section F (p. 7 - Nursing home only)
  transferredAssets60Months: YesNo
  trustTransfer60Months: YesNo
  assetTransfers: AssetTransferRow[]
  inProcessOfSellingProperty: YesNo
  changedDeedOrLifeEstate60Months: YesNo
  changedDeedWhen: string
  livedInLifeEstateHomeOneYear: YesNo
  purchasedMortgageOrNote60Months: YesNo
  purchasedMortgageWhen: string
  purchasedOrChangedAnnuity60Months: YesNo
  purchasedAnnuityWhen: string
  gaveFacilityDeposit: YesNo

  // Section G (p. 7 - Nursing home only)
  filedUsTaxReturnsLast4Years: YesNo
}

export interface SignatureEntry {
  id: string
  signerLabel: string
  signatureName: string
  dateSigned: string
}

export interface SectionJState {
  readTermsAndRights: boolean
  adultSignatures: SignatureEntry[]
  suppCertificationAgreed: boolean
  suppApplicantSignature: string
  suppApplicantDate: string
  suppSpouseSignature: string
  suppSpouseDate: string
  signedDigest: string
}

export interface MedicaidFormState {
  sectionA: SectionAState
  householdMembers: HouseholdMember[]
  anyoneInHouseholdVeteran: YesNo
  veteranName: string
  sectionC: SectionCState
  sectionD: SectionDState
  sectionE: SectionEState
  sectionF: SectionFState
  sectionG: SectionGState
  sectionH: SectionHState
  sectionI: SectionIState
  supplementA: SupplementAState
  sectionJ: SectionJState
  documentUploads: Record<string, string>
}

export interface EvidenceRequirement {
  id: string
  title: string
  sourceRef: string
  triggeredBy: string
  examples: string[]
  slateScope?: ScopeId
  slateSatisfies: boolean
  slateNote?: string
  status: 'verified' | 'uploaded' | 'needed'
  verifiedBy?: string
  uploadedFileName?: string
  requiredForSubmission: boolean
}

export interface SlateMetaEntry {
  by: string
  at: string
}

export type SlateMeta = Partial<Record<ScopeId, SlateMetaEntry>>

export interface FieldInventoryItem {
  id: string
  form: 'DOH-4220' | 'DOH-5178A'
  section: string
  page: string
  stepId: StepId | 'excluded_office_use'
  scope: 'household' | 'person' | 'supplement_applicant' | 'office_use'
  label: string
  requiredRule: string
  proofRule?: string
  slateScope?: ScopeId
  notes?: string
}

/**
 * Traceable source inventory mapping DOH-4220 (1/23) and Supplement A DOH-5178A (8/15)
 * sections, questions, proof rules, Slate scope mappings, and office-use exclusions.
 */
export const MEDICAID_FIELD_INVENTORY: FieldInventoryItem[] = [
  { id: 'A.name', form: 'DOH-4220', section: 'A', page: 'p. 1', stepId: 'about_you', scope: 'household', label: 'Legal First Name, Middle Initial, Legal Last Name', requiredRule: 'Required', slateScope: 'identity' },
  { id: 'A.phones_lang', form: 'DOH-4220', section: 'A', page: 'p. 1', stepId: 'about_you', scope: 'household', label: 'Primary Phone #, Another Phone #, Speak/Read Language', requiredRule: 'Primary phone required; others optional' },
  { id: 'A.home_address', form: 'DOH-4220', section: 'A', page: 'p. 1', stepId: 'about_you', scope: 'household', label: 'HOME ADDRESS of the persons applying for health insurance / Check here if homeless', requiredRule: 'Required unless homeless', proofRule: 'Home address proof dated within 6 months', slateScope: 'residency' },
  { id: 'A.mailing_contact', form: 'DOH-4220', section: 'A', page: 'p. 1', stepId: 'about_you', scope: 'household', label: 'MAILING ADDRESS if different & OPTIONAL contact person permissions', requiredRule: 'Optional; permissions required when contact added' },
  { id: 'A.alt_format', form: 'DOH-4220', section: 'A', page: 'p. 1', stepId: 'about_you', scope: 'household', label: 'Important Notice: Options Available to Applicants Who May Be Blind or Visually Impaired', requiredRule: 'Optional' },
  { id: 'B.roster', form: 'DOH-4220', section: 'B', page: 'pp. 2-3', stepId: 'household_roster', scope: 'person', label: 'Household members, applying Yes/No, parent of applying child, relationship to Box 1, veteran status', requiredRule: 'At least 1 household member and 1 applying person', slateScope: 'household', notes: 'Slate household roster supplies names/relationships; individual demographics remain applicant-entered.' },
  { id: 'B.details', form: 'DOH-4220', section: 'B', page: 'pp. 2-3', stepId: 'household_details', scope: 'person', label: 'Birth name, city/state/country of birth, DOB, Sex, Gender Identity (optional), Pregnancy/Due date, Public health coverage & Benefit Card ID, SSN, Citizenship/Immigration Status, Race/Ethnic Group (optional), IHS service', requiredRule: 'DOB, Sex, Citizenship required for applying members; SSN optional for non-applying or non-qualified non-citizens', proofRule: 'Identity, Citizenship/Immigration Status, and DOB (waived for Medicare beneficiaries per DOH-4220I p. 1)', slateScope: 'identity', notes: 'Slate identity verifies DOB and SSN last 4 for Box 1 only; last 4 does not verify full 9-digit SSN.' },
  { id: 'C.income', form: 'DOH-4220', section: 'C', page: 'p. 4', stepId: 'income', scope: 'household', label: 'Earnings from Work, Unearned Income, Contributions, Other, Adults without income, Q1 Living explanation', requiredRule: 'Either income entries or explicit none checks + Q1 living explanation when no income', proofRule: 'Proof of current gross income for last 4 weeks', slateScope: 'income' },
  { id: 'C.work_support', form: 'DOH-4220', section: 'C', page: 'p. 4', stepId: 'work_school_support', scope: 'household', label: 'Q2 Changed/stopped job last 3 months, Q3 Student status, Q4 Childcare/disabled adult care, Q5 Family Planning only, Q6 Court-ordered support', requiredRule: 'Q2-Q6 Yes/No required; follow-ups required when Yes', proofRule: 'Student proof if employed college student; childcare receipts; court order for Q6' },
  { id: 'D.insurance', form: 'DOH-4220', section: 'D', page: 'p. 5', stepId: 'health_insurance', scope: 'household', label: 'Q1 Medicare (+ MSP-only route), Q2 Other commercial/LTC insurance, Q3 Current job offers health insurance', requiredRule: 'Q1-Q3 Yes/No required; MSP-only jumps from D to G and skips Supplement A', proofRule: 'Medicare card/application proof; front & back of commercial insurance card' },
  { id: 'E.housing', form: 'DOH-4220', section: 'E', page: 'p. 5', stepId: 'housing_and_care', scope: 'household', label: 'Q1 Monthly housing payment, Q2 Separate water payment & frequency, Q3 Free housing as part of pay', requiredRule: 'Skipped for MSP-only; Q3 required otherwise', proofRule: 'Water bill if paying water separately' },
  { id: 'F.care_needs', form: 'DOH-4220', section: 'F', page: 'p. 5', stepId: 'housing_and_care', scope: 'household', label: 'Q1 Residential treatment/nursing home care, Q2 Blind/disabled/chronically ill', requiredRule: 'Skipped for MSP-only; Yes triggers Supplement A (and Q1 Yes triggers F-G)' },
  { id: 'G.medical_bills', form: 'DOH-4220', section: 'G', page: 'p. 6', stepId: 'medical_bills_health', scope: 'household', label: 'Q1 Medical bills this month or prior 3 months, Q2 Older unpaid bills, Q3 Moved into county past 3 months, Q4 Pending injury lawsuit, Q5 Workers Comp/third-party injury', requiredRule: 'Q1-Q5 Yes/No required', proofRule: '3-month medical bills, income & prior address proof for bill months' },
  { id: 'H.absent', form: 'DOH-4220', section: 'H', page: 'p. 6', stepId: 'absent_parent_spouse', scope: 'household', label: 'Q1 Deceased spouse/parent, Q2 Parent of applying child outside home (+ Good Cause), Q3 Married to spouse outside home (+ Good Cause)', requiredRule: 'Skipped for MSP-only; optional for pregnant or children-only applicants; Good Cause excuses details' },
  { id: 'I.health_plan', form: 'DOH-4220', section: 'I', page: 'p. 7', stepId: 'health_plan', scope: 'person', label: 'Health Plan Selection, Preferred Doctor/Clinic, Current Provider checkbox, OB/GYN, AI/AN opt-out', requiredRule: 'Skipped for Medicare recipients and MSP-only' },
  { id: 'J.signature', form: 'DOH-4220', section: 'J', page: 'pp. 7-9', stepId: 'sign_and_submit', scope: 'household', label: 'Section J Signature, Terms Rights & Responsibilities, Health Care Proxy', requiredRule: 'Each applying adult (or representative) dated signature required' },
  { id: 'Office.use', form: 'DOH-4220', section: 'Office Use Only', page: 'p. 10', stepId: 'excluded_office_use', scope: 'office_use', label: 'For Office Use Only (Assistor & LDSS disposition fields)', requiredRule: 'Excluded from applicant flow' },
  { id: 'SuppA.A', form: 'DOH-5178A', section: 'A', page: 'pp. 1-2', stepId: 'supp_applicant_spouse', scope: 'supplement_applicant', label: 'Applicant(s), chronically ill, certified blind (proof), MBI-WPD, facility & prior addresses, Spouse details', requiredRule: 'Required when Supplement A applies', proofRule: 'Proof of certified blindness if Yes' },
  { id: 'SuppA.B', form: 'DOH-5178A', section: 'B', page: 'p. 3', stepId: 'supp_care_services', scope: 'household', label: 'What Care and Services are you Applying for? (General Medicaid / Community-based LTC / Nursing Home Care)', requiredRule: 'Required when Supplement A applies; drives resource proof & F-G visibility' },
  { id: 'SuppA.C1-2', form: 'DOH-5178A', section: 'C.1-2', page: 'p. 4', stepId: 'supp_bank_retirement', scope: 'household', label: 'Checking/Savings/CDs & Retirement Accounts (NONE or entries + 60-month closed accounts for nursing home)', requiredRule: 'Each group needs NONE or at least one entry' },
  { id: 'SuppA.C3-4', form: 'DOH-5178A', section: 'C.3-4', page: 'pp. 4-5', stepId: 'supp_investments_insurance', scope: 'household', label: 'Annuities/Stocks/Bonds/Mutual Funds & Life Insurance Policies', requiredRule: 'Each group needs NONE or at least one entry', proofRule: 'Required for community LTC or nursing home when listed' },
  { id: 'SuppA.C5-8', form: 'DOH-5178A', section: 'C.5-8', page: 'pp. 5-6', stepId: 'supp_burial_trusts_vehicles', scope: 'household', label: 'Burial Assets/Contracts, Trust Accounts, Vehicle(s), Other Resources', requiredRule: 'Each group needs NONE or answers/entries', proofRule: 'Copies of burial agreements/funds and trust documents when applicable' },
  { id: 'SuppA.D-E', form: 'DOH-5178A', section: 'D-E', page: 'p. 6', stepId: 'supp_home_property', scope: 'household', label: 'Homestead ownership, intent to return, occupants, equity & Real Property other than home', requiredRule: 'D1 and E Yes/No required; follow-ups conditional', proofRule: 'Proof of legal impediment if applicable; deed for other real property' },
  { id: 'SuppA.F', form: 'DOH-5178A', section: 'F', page: 'p. 7', stepId: 'supp_asset_transfers', scope: 'household', label: 'Asset Transfers (60-month look-back Q1a-g) & Facility Deposits (Q2)', requiredRule: 'Shown & required only for nursing home coverage', proofRule: 'Copy of facility deposit agreement if Q2 Yes' },
  { id: 'SuppA.G', form: 'DOH-5178A', section: 'G', page: 'p. 7', stepId: 'supp_tax_returns', scope: 'household', label: 'U.S. income tax returns in the last four years', requiredRule: 'Shown & required only for nursing home coverage', proofRule: 'Complete copies of 4 years of federal returns including schedules (Slate tax covers 1 recent year summary only)', slateScope: 'tax' },
  { id: 'SuppA.H-I', form: 'DOH-5178A', section: 'H-I', page: 'p. 8', stepId: 'sign_and_submit', scope: 'household', label: 'Important Information (Liens, Transfers, Annuities) & Certification and Authorization Signatures', requiredRule: 'Required on Sign and submit when Supplement A applies' },
]

export const ALL_STEP_DEFINITIONS: Record<StepId, StepDefinition> = {
  about_you: { id: 'about_you', title: 'About you', shortTitle: 'About you', sourceRef: 'DOH-4220 Section A, p. 1' },
  household_roster: { id: 'household_roster', title: 'Household roster', shortTitle: 'Household roster', sourceRef: 'DOH-4220 Section B, pp. 2–3' },
  household_details: { id: 'household_details', title: 'Household member details', shortTitle: 'Member details', sourceRef: 'DOH-4220 Section B, pp. 2–3' },
  income: { id: 'income', title: 'Income', shortTitle: 'Income', sourceRef: 'DOH-4220 Section C, p. 4' },
  work_school_support: { id: 'work_school_support', title: 'Work, school, and support costs', shortTitle: 'Work & support', sourceRef: 'DOH-4220 Section C, p. 4' },
  health_insurance: { id: 'health_insurance', title: 'Health insurance', shortTitle: 'Health insurance', sourceRef: 'DOH-4220 Section D, p. 5' },
  housing_and_care: { id: 'housing_and_care', title: 'Housing and care needs', shortTitle: 'Housing & care', sourceRef: 'DOH-4220 Sections E–F, p. 5' },
  medical_bills_health: { id: 'medical_bills_health', title: 'Medical bills and health circumstances', shortTitle: 'Medical bills', sourceRef: 'DOH-4220 Section G, p. 6' },
  absent_parent_spouse: { id: 'absent_parent_spouse', title: 'Parent or spouse outside the household', shortTitle: 'Parent or spouse', sourceRef: 'DOH-4220 Section H, p. 6' },
  health_plan: { id: 'health_plan', title: 'Health plan', shortTitle: 'Health plan', sourceRef: 'DOH-4220 Section I, p. 7' },
  supp_applicant_spouse: {
    id: 'supp_applicant_spouse',
    title: 'Supplement A: Applicant, spouse, and facility details',
    shortTitle: 'Supp. A: Applicant',
    sourceRef: 'Supplement A (DOH-5178A) Section A, pp. 1–2',
    isSupplementA: true,
  },
  supp_care_services: {
    id: 'supp_care_services',
    title: 'Supplement A: Care and services requested',
    shortTitle: 'Supp. A: Care type',
    sourceRef: 'Supplement A (DOH-5178A) Section B, p. 3',
    isSupplementA: true,
  },
  supp_bank_retirement: {
    id: 'supp_bank_retirement',
    title: 'Supplement A: Bank and retirement accounts',
    shortTitle: 'Supp. A: Bank & IRA',
    sourceRef: 'Supplement A (DOH-5178A) Section C.1–2, p. 4',
    isSupplementA: true,
  },
  supp_investments_insurance: {
    id: 'supp_investments_insurance',
    title: 'Supplement A: Investments and insurance',
    shortTitle: 'Supp. A: Investments',
    sourceRef: 'Supplement A (DOH-5178A) Section C.3–4, pp. 4–5',
    isSupplementA: true,
  },
  supp_burial_trusts_vehicles: {
    id: 'supp_burial_trusts_vehicles',
    title: 'Supplement A: Burial assets, trusts, vehicles, and other resources',
    shortTitle: 'Supp. A: Resources',
    sourceRef: 'Supplement A (DOH-5178A) Section C.5–8, pp. 5–6',
    isSupplementA: true,
  },
  supp_home_property: {
    id: 'supp_home_property',
    title: 'Supplement A: Home and other property',
    shortTitle: 'Supp. A: Property',
    sourceRef: 'Supplement A (DOH-5178A) Sections D–E, p. 6',
    isSupplementA: true,
  },
  supp_asset_transfers: {
    id: 'supp_asset_transfers',
    title: 'Supplement A: Asset transfers and facility deposits',
    shortTitle: 'Supp. A: Transfers',
    sourceRef: 'Supplement A (DOH-5178A) Section F, p. 7',
    isSupplementA: true,
    isNursingHomeOnly: true,
  },
  supp_tax_returns: {
    id: 'supp_tax_returns',
    title: 'Supplement A: Tax returns',
    shortTitle: 'Supp. A: Tax returns',
    sourceRef: 'Supplement A (DOH-5178A) Section G, p. 7',
    isSupplementA: true,
    isNursingHomeOnly: true,
  },
  supporting_documents: {
    id: 'supporting_documents',
    title: 'Supporting documents',
    shortTitle: 'Documents',
    sourceRef: 'DOH-4220I pp. 4–6 & SEND PROOF callouts',
  },
  review: { id: 'review', title: 'Review answers', shortTitle: 'Review', sourceRef: 'Sections A–I & applicable Supplement A' },
  sign_and_submit: {
    id: 'sign_and_submit',
    title: 'Sign and submit',
    shortTitle: 'Sign & submit',
    sourceRef: 'DOH-4220 Section J, pp. 7–9 & Supplement A Sections H–I',
  },
}

let rowCounter = 1
export function nextRowId(prefix: string): string {
  rowCounter += 1
  return `${prefix}_${rowCounter}`
}

export function createEmptyMember(overrides: Partial<HouseholdMember> = {}): HouseholdMember {
  return {
    id: overrides.id ?? nextRowId('member'),
    fullLegalName: '',
    birthNameBeforeMarriage: '',
    birthCity: '',
    birthState: '',
    birthCountry: 'United States',
    dateOfBirth: '',
    sex: '',
    genderIdentity: '',
    genderIdentityDescription: '',
    isApplying: 'yes',
    isPregnant: 'no',
    dueDate: '',
    isParentOfApplyingChild: 'no',
    relationshipToBox1: '',
    publicCoverageHistory: [],
    benefitCardId: '',
    ssn: '',
    citizenshipStatus: '',
    immigrationStatusDate: '',
    raceCodes: [],
    aapiSubgroup: '',
    isHispanicOrLatino: false,
    receivedIhsService: 'no',
    ...overrides,
  }
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export function createInitialMedicaidState(): MedicaidFormState {
  return {
    sectionA: {
      firstName: '',
      middleInitial: '',
      lastName: '',
      primaryPhone: '',
      primaryPhoneType: 'cell',
      anotherPhone: '',
      anotherPhoneType: 'home',
      languageSpeak: 'English',
      languageRead: 'English',
      homeStreet: '',
      homeApt: '',
      homeCity: '',
      homeState: 'CO',
      homeZip: '',
      homeCounty: '',
      isHomeless: false,
      mailingDifferent: false,
      mailingStreet: '',
      mailingApt: '',
      mailingCity: '',
      mailingState: 'CO',
      mailingZip: '',
      hasContactPerson: false,
      contactPerson: {
        name: '',
        street: '',
        apt: '',
        city: '',
        state: 'CO',
        zip: '',
        phone: '',
        phoneType: 'cell',
        canApplyOrRenew: false,
        canDiscussCase: false,
        canReceiveNotices: false,
      },
      alternativeNoticeFormat: '',
    },
    householdMembers: [
      createEmptyMember({
        id: 'member_1',
        relationshipToBox1: 'SELF',
        isApplying: 'yes',
      }),
    ],
    anyoneInHouseholdVeteran: '',
    veteranName: '',
    sectionC: {
      isSelfEmployed: false,
      noEarningsFromWork: false,
      earnings: [],
      noUnearnedIncome: false,
      unearned: [],
      noContributions: false,
      contributions: [],
      noOtherIncome: false,
      otherIncome: [],
      adultsWithoutIncome: '',
      noIncomeLivingExplanation: '',
      changedOrStoppedJobLast3Months: '',
      lastJobDate: '',
      lastJobEmployer: '',
      isStudent: '',
      studentAttendance: '',
      studentLevel: '',
      studentName: '',
      paysForCare: '',
      careExpenses: [],
      interestedInFamilyPlanningOnly: '',
      paysCourtOrderedSupport: '',
      courtOrderedSupportWho: '',
      courtOrderedSupportAmount: '',
    },
    sectionD: {
      hasMedicare: '',
      applyingForMspOnly: false,
      hasOtherCommercialInsurance: '',
      commercialInsuredName: '',
      commercialPersonsCovered: '',
      commercialPolicyCost: '',
      commercialEndDate: '',
      jobOffersHealthInsurance: '',
    },
    sectionE: {
      monthlyHousingPayment: '',
      paysWaterSeparately: '',
      waterAmount: '',
      waterFrequency: '',
      receivesFreeHousingAsPay: '',
    },
    sectionF: {
      inFacilityOrNursingHome: '',
      isBlindDisabledOrChronicallyIll: '',
    },
    sectionG: {
      hasRecentMedicalBills: '',
      recentBillsName: '',
      recentBillsMonths: '',
      recentBillsPaidSeekingReimbursement: false,
      hasOlderUnpaidMedicalBills: '',
      movedIntoCountyPast3Months: '',
      movedWho: '',
      movedFromState: '',
      movedFromCounty: '',
      hasPendingInjuryLawsuit: '',
      lawsuitWho: '',
      hasWorkersCompOrCausedInjury: '',
      workersCompWho: '',
    },
    sectionH: {
      spouseOrParentDeceased: '',
      deceasedApplicantName: '',
      parentLivesOutsideHome: '',
      parentGoodCauseFear: false,
      absentParents: [],
      marriedToSpouseOutsideHome: '',
      marriedApplicantName: '',
      spouseGoodCauseFear: false,
      absentSpouseName: '',
      absentSpouseStreet: '',
      absentSpouseCityState: '',
      absentSpouseDob: '',
      absentSpouseSsn: '',
    },
    sectionI: {
      aianOptOutOfHealthPlan: false,
      choices: {},
    },
    supplementA: {
      applicants: [],
      isChronicallyIll: '',
      isCertifiedBlind: '',
      interestedInMbiWpd: '',
      applicantInFacility: '',
      facilityApplicantName: '',
      facilityName: '',
      facilityDateAdmitted: '',
      facilityPhone: '',
      facilityStreet: '',
      facilityCity: '',
      facilityState: 'CO',
      facilityZip: '',
      previousAddress: '',
      previousCity: '',
      previousState: 'CO',
      previousZip: '',
      secondPreviousAddress: '',
      secondPreviousCity: '',
      secondPreviousState: 'CO',
      secondPreviousZip: '',
      hasSpouseNotListedAbove: '',
      spouseLastName: '',
      spouseFirstName: '',
      spouseMiddleInitial: '',
      spouseMaidenOrOtherName: '',
      spouseSsn: '',
      spouseDob: '',
      spouseStreet: '',
      spouseCity: '',
      spouseState: 'CO',
      spouseZip: '',
      spouseInFacility: '',
      spouseFacilityName: '',
      spouseFacilityDateAdmitted: '',
      spouseFacilityPhone: '',
      spouseFacilityStreet: '',
      spouseFacilityCity: '',
      spouseFacilityState: 'CO',
      spouseFacilityZip: '',
      spouseDeceased: '',
      spouseDateOfDeath: '',
      careServiceType: '',
      closedAccountExplanation: '',
      transactionsOver2000Explanation: '',
      noBankAccounts: false,
      bankAccounts: [],
      noRetirementAccounts: false,
      retirementAccounts: [],
      noInvestments: false,
      investments: [],
      noLifeInsurance: false,
      lifeInsurance: [],
      noBurialAssets: false,
      hasPrePaidFuneral: '',
      hasBurialPlot: '',
      hasBurialBankFund: '',
      burialBankAccounts: [],
      applicantHasBurialLifeInsurance: '',
      applicantBurialPolicyNumber: '',
      applicantBurialFullCashValue: '',
      spouseHasBurialLifeInsurance: '',
      spouseBurialPolicyNumber: '',
      spouseBurialFullCashValue: '',
      noTrusts: false,
      trusts: [],
      noVehicles: false,
      vehicles: [],
      noOtherResources: false,
      otherResources: [],
      ownsHomeOrLifeEstate: '',
      intendsToReturnHome: '',
      anyoneLivingInHome: '',
      whoLivingInHome: '',
      homeOccupantRelationship: '',
      childInHomeDisabled: '',
      hasLegalImpedimentToSell: false,
      homeEquityValue: '',
      ownsOtherRealProperty: '',
      otherPropertyCategories: [],
      otherRealProperties: [],
      transferredAssets60Months: '',
      trustTransfer60Months: '',
      assetTransfers: [],
      inProcessOfSellingProperty: '',
      changedDeedOrLifeEstate60Months: '',
      changedDeedWhen: '',
      livedInLifeEstateHomeOneYear: '',
      purchasedMortgageOrNote60Months: '',
      purchasedMortgageWhen: '',
      purchasedOrChangedAnnuity60Months: '',
      purchasedAnnuityWhen: '',
      gaveFacilityDeposit: '',
      filedUsTaxReturnsLast4Years: '',
    },
    sectionJ: {
      readTermsAndRights: false,
      adultSignatures: [],
      suppCertificationAgreed: false,
      suppApplicantSignature: '',
      suppApplicantDate: todayIsoDate(),
      suppSpouseSignature: '',
      suppSpouseDate: todayIsoDate(),
      signedDigest: '',
    },
    documentUploads: {},
  }
}

export type DemoScenarioId = 'standard_family' | 'supplement_a_community' | 'supplement_a_nursing' | 'msp_only'

export interface DemoScenarioMeta {
  id: DemoScenarioId
  label: string
  badge: string
  description: string
}

export const DEMO_SCENARIOS: DemoScenarioMeta[] = [
  {
    id: 'standard_family',
    label: 'Standard Medicaid (Maria Alvarez)',
    badge: '13 steps',
    description: 'Fictional 3-person household without Supplement A triggers. Works seamlessly with Slate Connect.',
  },
  {
    id: 'supplement_a_community',
    label: 'Supplement A — Community LTC (Arthur Vance, age 68)',
    badge: '18 steps · Supp. A (A–E)',
    description: 'Fictional age 68 applicant with chronic illness seeking community-based long-term care services.',
  },
  {
    id: 'supplement_a_nursing',
    label: 'Supplement A — Nursing Home (Eleanor Vance, age 74)',
    badge: '20 steps · Supp. A (A–G)',
    description: 'Fictional nursing home resident with 60-month closed accounts, asset transfers, facility deposit, and 4-year tax returns.',
  },
  {
    id: 'msp_only',
    label: 'MSP-Only Route (Robert Chen, age 67)',
    badge: '10 steps · Skips E, F, H, I & Supp. A',
    description: 'Fictional Medicare beneficiary applying for the Medicare Savings Program only (Section D jump to Section G).',
  },
]

export function buildDemoScenario(id: DemoScenarioId): MedicaidFormState {
  const base = createInitialMedicaidState()
  const today = todayIsoDate()

  if (id === 'standard_family') {
    base.sectionA = {
      ...base.sectionA,
      firstName: 'Maria',
      middleInitial: 'E',
      lastName: 'Alvarez',
      primaryPhone: '(555) 014-4821',
      primaryPhoneType: 'cell',
      languageSpeak: 'English',
      languageRead: 'English',
      homeStreet: '1420 Juniper Ave',
      homeApt: '3B',
      homeCity: 'Lakeview',
      homeState: 'CO',
      homeZip: '80999',
      homeCounty: 'Lakeview County',
    }
    base.householdMembers = [
      createEmptyMember({
        id: 'member_1',
        fullLegalName: 'Maria Elena Alvarez',
        birthCity: 'Lakeview',
        birthState: 'CO',
        birthCountry: 'United States',
        dateOfBirth: '1989-03-14',
        sex: 'female',
        genderIdentity: 'female',
        isApplying: 'yes',
        isPregnant: 'no',
        isParentOfApplyingChild: 'yes',
        relationshipToBox1: 'SELF',
        ssn: '000-00-4821',
        citizenshipStatus: 'us_citizen',
        isHispanicOrLatino: true,
        receivedIhsService: 'no',
      }),
      createEmptyMember({
        id: 'member_2',
        fullLegalName: 'Sofia Alvarez',
        birthCity: 'Lakeview',
        birthState: 'CO',
        birthCountry: 'United States',
        dateOfBirth: '2017-05-22',
        sex: 'female',
        isApplying: 'yes',
        isPregnant: 'no',
        isParentOfApplyingChild: 'no',
        relationshipToBox1: 'Daughter',
        ssn: '000-00-1102',
        citizenshipStatus: 'us_citizen',
        isHispanicOrLatino: true,
        receivedIhsService: 'no',
      }),
      createEmptyMember({
        id: 'member_3',
        fullLegalName: 'Mateo Alvarez',
        birthCity: 'Lakeview',
        birthState: 'CO',
        birthCountry: 'United States',
        dateOfBirth: '2020-09-08',
        sex: 'male',
        isApplying: 'yes',
        isPregnant: 'no',
        isParentOfApplyingChild: 'no',
        relationshipToBox1: 'Son',
        ssn: '000-00-1103',
        citizenshipStatus: 'us_citizen',
        isHispanicOrLatino: true,
        receivedIhsService: 'no',
      }),
    ]
    base.anyoneInHouseholdVeteran = 'no'
    base.sectionC = {
      ...base.sectionC,
      earnings: [
        {
          id: 'inc_1',
          personName: 'Maria Elena Alvarez',
          typeOrSource: 'Wages — Riverbend Grocery Co.',
          amountBeforeTaxes: '992.31',
          frequency: 'every_two_weeks',
        },
      ],
      noUnearnedIncome: true,
      noContributions: true,
      noOtherIncome: true,
      changedOrStoppedJobLast3Months: 'no',
      isStudent: 'no',
      paysForCare: 'yes',
      careExpenses: [
        {
          id: 'care_1',
          personName: 'Mateo Alvarez',
          amount: '240.00',
          frequency: 'monthly',
        },
      ],
      interestedInFamilyPlanningOnly: 'no',
      paysCourtOrderedSupport: 'no',
    }
    base.sectionD = {
      ...base.sectionD,
      hasMedicare: 'no',
      applyingForMspOnly: false,
      hasOtherCommercialInsurance: 'no',
      jobOffersHealthInsurance: 'no',
    }
    base.sectionE = {
      monthlyHousingPayment: '1150.00',
      paysWaterSeparately: 'no',
      waterAmount: '',
      waterFrequency: '',
      receivesFreeHousingAsPay: 'no',
    }
    base.sectionF = {
      inFacilityOrNursingHome: 'no',
      isBlindDisabledOrChronicallyIll: 'no',
    }
    base.sectionG = {
      ...base.sectionG,
      hasRecentMedicalBills: 'no',
      hasOlderUnpaidMedicalBills: 'no',
      movedIntoCountyPast3Months: 'no',
      hasPendingInjuryLawsuit: 'no',
      hasWorkersCompOrCausedInjury: 'no',
    }
    base.sectionH = {
      ...base.sectionH,
      spouseOrParentDeceased: 'no',
      parentLivesOutsideHome: 'yes',
      parentGoodCauseFear: true,
      marriedToSpouseOutsideHome: 'no',
    }
    base.sectionI = {
      aianOptOutOfHealthPlan: false,
      choices: {
        member_1: {
          memberId: 'member_1',
          planName: 'Columbia Care Managed Health Plan',
          preferredDoctorOrClinic: 'Lakeview Community Health Center',
          isCurrentProvider: true,
          obgyn: 'Dr. Priya Patel',
        },
        member_2: {
          memberId: 'member_2',
          planName: 'Columbia Care Managed Health Plan',
          preferredDoctorOrClinic: 'Lakeview Pediatrics',
          isCurrentProvider: true,
          obgyn: '',
        },
        member_3: {
          memberId: 'member_3',
          planName: 'Columbia Care Managed Health Plan',
          preferredDoctorOrClinic: 'Lakeview Pediatrics',
          isCurrentProvider: true,
          obgyn: '',
        },
      },
    }
    base.documentUploads = {
      home_address: 'lease-agreement-1420-juniper.pdf',
      identity_member_1: 'state-id-maria-alvarez.pdf',
      identity_member_2: 'birth-cert-sofia-alvarez.pdf',
      identity_member_3: 'birth-cert-mateo-alvarez.pdf',
      income_current: 'riverbend-paystubs-last-4-weeks.pdf',
      dependent_care: 'sunshine-daycare-receipt.pdf',
    }
    base.sectionJ = {
      ...base.sectionJ,
      readTermsAndRights: true,
      adultSignatures: [
        {
          id: 'sig_member_1',
          signerLabel: 'Maria Elena Alvarez',
          signatureName: 'Maria Elena Alvarez',
          dateSigned: today,
        },
      ],
    }
    return base
  }

  if (id === 'supplement_a_community') {
    base.sectionA = {
      ...base.sectionA,
      firstName: 'Arthur',
      middleInitial: 'J',
      lastName: 'Vance',
      primaryPhone: '(555) 018-6801',
      primaryPhoneType: 'home',
      languageSpeak: 'English',
      languageRead: 'English',
      homeStreet: '412 Cedar Ridge Rd',
      homeApt: '',
      homeCity: 'Brookside',
      homeState: 'CO',
      homeZip: '80412',
      homeCounty: 'Brookside County',
      alternativeNoticeFormat: 'large_print',
    }
    base.householdMembers = [
      createEmptyMember({
        id: 'member_1',
        fullLegalName: 'Arthur James Vance',
        birthCity: 'Brookside',
        birthState: 'CO',
        birthCountry: 'United States',
        dateOfBirth: '1958-06-19',
        sex: 'male',
        isApplying: 'yes',
        isPregnant: 'no',
        isParentOfApplyingChild: 'no',
        relationshipToBox1: 'SELF',
        publicCoverageHistory: ['medicaid'],
        benefitCardId: 'CBIC-88412A',
        ssn: '000-00-6801',
        citizenshipStatus: 'us_citizen',
        raceCodes: ['W'],
        receivedIhsService: 'no',
      }),
      createEmptyMember({
        id: 'member_2',
        fullLegalName: 'Clara Vance',
        birthNameBeforeMarriage: 'Clara Holloway',
        birthCity: 'Riverton',
        birthState: 'CO',
        birthCountry: 'United States',
        dateOfBirth: '1961-11-04',
        sex: 'female',
        isApplying: 'no',
        isPregnant: 'no',
        isParentOfApplyingChild: 'no',
        relationshipToBox1: 'Spouse',
        ssn: '000-00-6802',
        citizenshipStatus: 'us_citizen',
        raceCodes: ['W'],
        receivedIhsService: 'no',
      }),
    ]
    base.anyoneInHouseholdVeteran = 'yes'
    base.veteranName = 'Arthur James Vance'
    base.sectionC = {
      ...base.sectionC,
      noEarningsFromWork: true,
      unearned: [
        {
          id: 'inc_1',
          personName: 'Arthur James Vance',
          typeOrSource: 'Social Security Retirement',
          amountBeforeTaxes: '1420.00',
          frequency: 'monthly',
        },
        {
          id: 'inc_2',
          personName: 'Clara Vance',
          typeOrSource: 'State Pension',
          amountBeforeTaxes: '780.00',
          frequency: 'monthly',
        },
      ],
      noContributions: true,
      noOtherIncome: true,
      changedOrStoppedJobLast3Months: 'no',
      isStudent: 'no',
      paysForCare: 'no',
      interestedInFamilyPlanningOnly: 'no',
      paysCourtOrderedSupport: 'no',
    }
    base.sectionD = {
      ...base.sectionD,
      hasMedicare: 'yes',
      applyingForMspOnly: false,
      hasOtherCommercialInsurance: 'no',
      jobOffersHealthInsurance: 'no',
    }
    base.sectionE = {
      monthlyHousingPayment: '845.00',
      paysWaterSeparately: 'yes',
      waterAmount: '62.00',
      waterFrequency: 'every_month',
      receivesFreeHousingAsPay: 'no',
    }
    base.sectionF = {
      inFacilityOrNursingHome: 'no',
      isBlindDisabledOrChronicallyIll: 'yes',
    }
    base.sectionG = {
      ...base.sectionG,
      hasRecentMedicalBills: 'yes',
      recentBillsName: 'Arthur James Vance',
      recentBillsMonths: 'October 2026, November 2026',
      recentBillsPaidSeekingReimbursement: false,
      hasOlderUnpaidMedicalBills: 'no',
      movedIntoCountyPast3Months: 'no',
      hasPendingInjuryLawsuit: 'no',
      hasWorkersCompOrCausedInjury: 'no',
    }
    base.sectionH = {
      ...base.sectionH,
      spouseOrParentDeceased: 'no',
      parentLivesOutsideHome: 'no',
      marriedToSpouseOutsideHome: 'no',
    }
    base.supplementA = {
      ...base.supplementA,
      applicants: [
        {
          id: 'supp_app_1',
          memberId: 'member_1',
          legalLastName: 'Vance',
          legalFirstName: 'Arthur',
          middleInitial: 'J',
          maritalStatus: 'Married',
          ssn: '000-00-6801',
          dateOfBirth: '1958-06-19',
          dateOfDeath: '',
        },
      ],
      isChronicallyIll: 'yes',
      isCertifiedBlind: 'no',
      interestedInMbiWpd: 'no',
      applicantInFacility: 'no',
      hasSpouseNotListedAbove: 'yes',
      spouseLastName: 'Vance',
      spouseFirstName: 'Clara',
      spouseMiddleInitial: 'H',
      spouseMaidenOrOtherName: 'Clara Holloway',
      spouseSsn: '000-00-6802',
      spouseDob: '1961-11-04',
      spouseStreet: '412 Cedar Ridge Rd',
      spouseCity: 'Brookside',
      spouseState: 'CO',
      spouseZip: '80412',
      spouseInFacility: 'no',
      spouseDeceased: 'no',
      careServiceType: 'community_ltc',
      bankAccounts: [
        {
          id: 'bank_1',
          bankName: 'Columbia Valley Credit Union',
          accountNumber: 'XXXX-4410',
          owners: 'Arthur Vance & Clara Vance',
          currentBalance: '6450.00',
          dateClosed: '',
          balanceAtClosing: '',
        },
      ],
      noRetirementAccounts: true,
      noInvestments: true,
      lifeInsurance: [
        {
          id: 'life_1',
          companyName: 'Heartland Mutual Life',
          policyNumber: 'HML-90231',
          owners: 'Arthur James Vance',
          cashValue: '1250.00',
          faceValue: '5000.00',
          dateCancelled: '',
          cashOutValue: '',
        },
      ],
      noBurialAssets: false,
      hasPrePaidFuneral: 'yes',
      hasBurialPlot: 'no',
      hasBurialBankFund: 'no',
      applicantHasBurialLifeInsurance: 'no',
      spouseHasBurialLifeInsurance: 'no',
      noTrusts: true,
      vehicles: [
        {
          id: 'veh_1',
          owners: 'Arthur Vance & Clara Vance',
          yearMakeModel: '2016 Honda CR-V',
          fairMarketValue: '11200.00',
          amountOwed: '0.00',
          inUse: 'yes',
          dateSold: '',
        },
      ],
      noOtherResources: true,
      ownsHomeOrLifeEstate: 'yes',
      intendsToReturnHome: 'yes',
      homeEquityValue: '145000.00',
      ownsOtherRealProperty: 'no',
    }
    base.documentUploads = {
      home_address: 'mortgage-statement-cedar-ridge.pdf',
      income_current: 'ssa-award-letter-arthur-vance.pdf',
      medicare_proof: 'medicare-card-arthur-vance.pdf',
      water_bill: 'brookside-water-oct-2026.pdf',
      recent_medical_bills: 'brookside-clinic-bills-oct-nov.pdf',
      supp_life_insurance: 'heartland-life-policy-hml90231.pdf',
      supp_burial_assets: 'prepaid-funeral-agreement-vance.pdf',
    }
    base.sectionJ = {
      ...base.sectionJ,
      readTermsAndRights: true,
      adultSignatures: [
        {
          id: 'sig_member_1',
          signerLabel: 'Arthur James Vance',
          signatureName: 'Arthur James Vance',
          dateSigned: today,
        },
      ],
      suppCertificationAgreed: true,
      suppApplicantSignature: 'Arthur James Vance',
      suppApplicantDate: today,
      suppSpouseSignature: 'Clara Vance',
      suppSpouseDate: today,
    }
    return base
  }

  if (id === 'supplement_a_nursing') {
    base.sectionA = {
      ...base.sectionA,
      firstName: 'Eleanor',
      middleInitial: 'M',
      lastName: 'Vance',
      primaryPhone: '(555) 019-7400',
      primaryPhoneType: 'other',
      anotherPhone: '(555) 019-7411',
      anotherPhoneType: 'cell',
      languageSpeak: 'English',
      languageRead: 'English',
      homeStreet: '900 Oakridge Care Blvd',
      homeApt: 'Room 214',
      homeCity: 'Lakeview',
      homeState: 'CO',
      homeZip: '80999',
      homeCounty: 'Lakeview County',
      hasContactPerson: true,
      contactPerson: {
        name: 'David Vance (Authorized Representative)',
        street: '220 Maple Terrace',
        apt: '',
        city: 'Lakeview',
        state: 'CO',
        zip: '80998',
        phone: '(555) 019-7411',
        phoneType: 'cell',
        canApplyOrRenew: true,
        canDiscussCase: true,
        canReceiveNotices: true,
      },
    }
    base.householdMembers = [
      createEmptyMember({
        id: 'member_1',
        fullLegalName: 'Eleanor Marie Vance',
        birthNameBeforeMarriage: 'Eleanor Bennett',
        birthCity: 'Denver',
        birthState: 'CO',
        birthCountry: 'United States',
        dateOfBirth: '1952-02-11',
        sex: 'female',
        isApplying: 'yes',
        isPregnant: 'no',
        isParentOfApplyingChild: 'no',
        relationshipToBox1: 'SELF',
        ssn: '000-00-7400',
        citizenshipStatus: 'us_citizen',
        raceCodes: ['W'],
        receivedIhsService: 'no',
      }),
    ]
    base.anyoneInHouseholdVeteran = 'no'
    base.sectionC = {
      ...base.sectionC,
      noEarningsFromWork: true,
      unearned: [
        {
          id: 'inc_1',
          personName: 'Eleanor Marie Vance',
          typeOrSource: 'Social Security Survivor Benefits',
          amountBeforeTaxes: '1685.00',
          frequency: 'monthly',
        },
        {
          id: 'inc_2',
          personName: 'Eleanor Marie Vance',
          typeOrSource: 'Annuity Payout — Summit Life',
          amountBeforeTaxes: '320.00',
          frequency: 'monthly',
        },
      ],
      noContributions: true,
      noOtherIncome: true,
      changedOrStoppedJobLast3Months: 'no',
      isStudent: 'no',
      paysForCare: 'no',
      interestedInFamilyPlanningOnly: 'no',
      paysCourtOrderedSupport: 'no',
    }
    base.sectionD = {
      ...base.sectionD,
      hasMedicare: 'yes',
      applyingForMspOnly: false,
      hasOtherCommercialInsurance: 'yes',
      commercialInsuredName: 'Eleanor Marie Vance',
      commercialPersonsCovered: 'Eleanor Marie Vance',
      commercialPolicyCost: '$184/month',
      commercialEndDate: '',
      jobOffersHealthInsurance: 'no',
    }
    base.sectionE = {
      monthlyHousingPayment: '0.00',
      paysWaterSeparately: 'no',
      waterAmount: '',
      waterFrequency: '',
      receivesFreeHousingAsPay: 'no',
    }
    base.sectionF = {
      inFacilityOrNursingHome: 'yes',
      isBlindDisabledOrChronicallyIll: 'yes',
    }
    base.sectionG = {
      ...base.sectionG,
      hasRecentMedicalBills: 'yes',
      recentBillsName: 'Eleanor Marie Vance',
      recentBillsMonths: 'November 2026',
      recentBillsPaidSeekingReimbursement: false,
      hasOlderUnpaidMedicalBills: 'no',
      movedIntoCountyPast3Months: 'no',
      hasPendingInjuryLawsuit: 'no',
      hasWorkersCompOrCausedInjury: 'no',
    }
    base.sectionH = {
      ...base.sectionH,
      spouseOrParentDeceased: 'yes',
      deceasedApplicantName: 'Eleanor Marie Vance',
      parentLivesOutsideHome: 'no',
      marriedToSpouseOutsideHome: 'no',
    }
    base.supplementA = {
      ...base.supplementA,
      applicants: [
        {
          id: 'supp_app_1',
          memberId: 'member_1',
          legalLastName: 'Vance',
          legalFirstName: 'Eleanor',
          middleInitial: 'M',
          maritalStatus: 'Widowed',
          ssn: '000-00-7400',
          dateOfBirth: '1952-02-11',
          dateOfDeath: '',
        },
      ],
      isChronicallyIll: 'yes',
      isCertifiedBlind: 'no',
      interestedInMbiWpd: 'no',
      applicantInFacility: 'yes',
      facilityApplicantName: 'Eleanor Marie Vance',
      facilityName: 'Oakridge Skilled Nursing Center',
      facilityDateAdmitted: '2026-10-15',
      facilityPhone: '(555) 019-9000',
      facilityStreet: '900 Oakridge Care Blvd',
      facilityCity: 'Lakeview',
      facilityState: 'CO',
      facilityZip: '80999',
      previousAddress: '75 Birchwood Lane',
      previousCity: 'Lakeview',
      previousState: 'CO',
      previousZip: '80995',
      secondPreviousAddress: '',
      secondPreviousCity: '',
      secondPreviousState: 'CO',
      secondPreviousZip: '',
      hasSpouseNotListedAbove: 'yes',
      spouseLastName: 'Vance',
      spouseFirstName: 'Harold',
      spouseMiddleInitial: 'R',
      spouseMaidenOrOtherName: '',
      spouseSsn: '000-00-7499',
      spouseDob: '1949-08-22',
      spouseStreet: '75 Birchwood Lane',
      spouseCity: 'Lakeview',
      spouseState: 'CO',
      spouseZip: '80995',
      spouseInFacility: 'no',
      spouseDeceased: 'yes',
      spouseDateOfDeath: '2022-04-18',
      careServiceType: 'nursing_home',
      closedAccountExplanation:
        'Savings account at Mountain First Bank was closed on 2024-06-10; $4,200 balance was transferred into checking account XXXX-8821 to pay home health aides.',
      transactionsOver2000Explanation:
        '2024-06-10: $4,200 transfer to checking XXXX-8821 for in-home care invoices; 2026-10-15: $3,500 facility admission deposit to Oakridge Skilled Nursing Center.',
      bankAccounts: [
        {
          id: 'bank_1',
          bankName: 'Lakeview Community Bank',
          accountNumber: 'XXXX-8821',
          owners: 'Eleanor Marie Vance',
          currentBalance: '2180.00',
          dateClosed: '',
          balanceAtClosing: '',
        },
        {
          id: 'bank_2',
          bankName: 'Mountain First Bank (Closed)',
          accountNumber: 'XXXX-1904',
          owners: 'Eleanor Marie Vance',
          currentBalance: '0.00',
          dateClosed: '2024-06-10',
          balanceAtClosing: '4200.00',
        },
      ],
      retirementAccounts: [
        {
          id: 'ret_1',
          institutionName: 'Summit Retirement IRA',
          accountNumber: 'IRA-55019',
          owners: 'Eleanor Marie Vance',
          inPayOut: 'yes',
          currentBalance: '18400.00',
          dateClosed: '',
          balanceAtClosing: '',
        },
      ],
      investments: [
        {
          id: 'inv_1',
          institutionName: 'Summit Life Immediate Annuity',
          accountNumber: 'ANN-3302',
          owners: 'Eleanor Marie Vance',
          datePurchased: '2020-03-01',
          currentValue: '22000.00',
          dateClosedOrSold: '',
          valueAtClosing: '',
        },
      ],
      noLifeInsurance: true,
      noBurialAssets: false,
      hasPrePaidFuneral: 'yes',
      hasBurialPlot: 'yes',
      hasBurialBankFund: 'no',
      applicantHasBurialLifeInsurance: 'no',
      spouseHasBurialLifeInsurance: 'no',
      noTrusts: true,
      noVehicles: true,
      noOtherResources: true,
      ownsHomeOrLifeEstate: 'yes',
      intendsToReturnHome: 'no',
      anyoneLivingInHome: 'no',
      homeEquityValue: '162000.00',
      ownsOtherRealProperty: 'no',
      transferredAssets60Months: 'yes',
      trustTransfer60Months: 'no',
      assetTransfers: [
        {
          id: 'tr_1',
          assetDescription: '2014 Toyota Camry sold to neighbor at fair market value',
          dateOfTransfer: '2025-05-12',
          transferredToWhom: 'Samuel Ortiz (unrelated buyer)',
          amount: '6800.00',
        },
      ],
      inProcessOfSellingProperty: 'yes',
      changedDeedOrLifeEstate60Months: 'no',
      livedInLifeEstateHomeOneYear: 'no',
      purchasedMortgageOrNote60Months: 'no',
      purchasedOrChangedAnnuity60Months: 'no',
      gaveFacilityDeposit: 'yes',
      filedUsTaxReturnsLast4Years: 'yes',
    }
    base.documentUploads = {
      home_address: 'oakridge-admission-verification.pdf',
      income_current: 'ssa-survivor-and-annuity-statements.pdf',
      medicare_proof: 'medicare-card-eleanor-vance.pdf',
      commercial_insurance: 'medigap-card-front-back.pdf',
      recent_medical_bills: 'oakridge-nov-2026-statement.pdf',
      supp_investments: 'summit-annuity-60mo-statements.pdf',
      supp_burial_assets: 'irrevocable-funeral-and-plot-deed.pdf',
      supp_facility_deposit: 'oakridge-deposit-agreement.pdf',
      supp_tax_returns_4yr: 'federal-1040-returns-2022-2025.pdf',
    }
    base.sectionJ = {
      ...base.sectionJ,
      readTermsAndRights: true,
      adultSignatures: [
        {
          id: 'sig_member_1',
          signerLabel: 'Eleanor Marie Vance (or Authorized Representative)',
          signatureName: 'David Vance, Authorized Representative',
          dateSigned: today,
        },
      ],
      suppCertificationAgreed: true,
      suppApplicantSignature: 'David Vance, Authorized Representative',
      suppApplicantDate: today,
      suppSpouseSignature: '',
      suppSpouseDate: '',
    }
    return base
  }

  // msp_only
  base.sectionA = {
    ...base.sectionA,
    firstName: 'Robert',
    middleInitial: 'K',
    lastName: 'Chen',
    primaryPhone: '(555) 017-2290',
    primaryPhoneType: 'cell',
    languageSpeak: 'English',
    languageRead: 'English',
    homeStreet: '88 Harbor View Apt 4C',
    homeApt: '4C',
    homeCity: 'Lakeview',
    homeState: 'CO',
    homeZip: '80999',
    homeCounty: 'Lakeview County',
  }
  base.householdMembers = [
    createEmptyMember({
      id: 'member_1',
      fullLegalName: 'Robert K Chen',
      birthCity: 'Portland',
      birthState: 'OR',
      birthCountry: 'United States',
      dateOfBirth: '1959-04-02',
      sex: 'male',
      isApplying: 'yes',
      isPregnant: 'no',
      isParentOfApplyingChild: 'no',
      relationshipToBox1: 'SELF',
      ssn: '000-00-2290',
      citizenshipStatus: 'us_citizen',
      raceCodes: ['A'],
      aapiSubgroup: 'Chinese',
      receivedIhsService: 'no',
    }),
  ]
  base.anyoneInHouseholdVeteran = 'no'
  base.sectionC = {
    ...base.sectionC,
    noEarningsFromWork: true,
    unearned: [
      {
        id: 'inc_1',
        personName: 'Robert K Chen',
        typeOrSource: 'Social Security Retirement',
        amountBeforeTaxes: '1510.00',
        frequency: 'monthly',
      },
    ],
    noContributions: true,
    noOtherIncome: true,
    changedOrStoppedJobLast3Months: 'no',
    isStudent: 'no',
    paysForCare: 'no',
    interestedInFamilyPlanningOnly: 'no',
    paysCourtOrderedSupport: 'no',
  }
  base.sectionD = {
    ...base.sectionD,
    hasMedicare: 'yes',
    applyingForMspOnly: true,
    hasOtherCommercialInsurance: 'no',
    jobOffersHealthInsurance: 'no',
  }
  base.sectionG = {
    ...base.sectionG,
    hasRecentMedicalBills: 'no',
    hasOlderUnpaidMedicalBills: 'no',
    movedIntoCountyPast3Months: 'no',
    hasPendingInjuryLawsuit: 'no',
    hasWorkersCompOrCausedInjury: 'no',
  }
  base.documentUploads = {
    home_address: 'harbor-view-lease.pdf',
    income_current: 'ssa-2026-benefit-letter.pdf',
    medicare_proof: 'medicare-card-robert-chen.pdf',
  }
  base.sectionJ = {
    ...base.sectionJ,
    readTermsAndRights: true,
    adultSignatures: [
      {
        id: 'sig_member_1',
        signerLabel: 'Robert K Chen',
        signatureName: 'Robert K Chen',
        dateSigned: today,
      },
    ],
  }
  return base
}
