// Applicant-facing wording follows LDSS-4826 and LDSS-5166 (both Rev. 12/23).
export type SnapRoute = 'standard' | 'simplified'
export type StepId = 'about' | 'household' | 'income' | 'resources' | 'education' | 'housing' |
  'circumstances' | 'other' | 'representative' | 'documents' | 'review' | 'sign'
export type Answers = Record<string, string>

export interface Question {
  key: string
  label: string
  type?: 'date' | 'tel' | 'money' | 'whole' | 'yesno' | 'choices' | 'checks' | 'memo' | 'ssn' | 'check'
  options?: readonly string[]
  required?: boolean
  when?: (answers: Answers) => boolean
  demo?: string
  help?: string
}

export const FORMS = {
  standard: { id: 'LDSS-4826', title: 'Standard SNAP application', url: 'https://otda.ny.gov/programs/applications/4826.pdf' },
  simplified: { id: 'LDSS-5166', title: 'Simplified SNAP application', url: 'https://otda.ny.gov/programs/applications/5166.pdf' },
} as const

export type SnapStep = { id: StepId; title: string; sourceRef: string }
const step = (id: StepId, title: string, sourceRef: string): SnapStep => ({ id, title, sourceRef })
const review = step('review', 'Review answers', '')
export const STEPS = {
  standard: [
    step('about', 'Application and contact', 'Cover and pp. 1–2'),
    step('household', 'Household', 'p. 2'),
    step('income', 'Income and dependent care', 'p. 3'),
    step('resources', 'Resources', 'p. 3'),
    step('education', 'Education and language', 'p. 4'),
    step('housing', 'Housing, utilities, and support', 'p. 4'),
    step('circumstances', 'Medical costs, school, and work', 'pp. 4–5'),
    step('other', 'Other circumstances and changes', 'pp. 2, 5, 9'),
    step('representative', 'Representative and assistance', 'p. 8'),
    step('documents', 'Supporting documents', 'pp. 1–9'),
    review,
    step('sign', 'Sign and submit', 'pp. 2, 5–8'),
  ],
  simplified: [
    step('about', 'Application and contact', 'Introduction and p. 1'),
    step('household', 'Household', 'p. 1'),
    step('income', 'Income', 'p. 2'),
    step('housing', 'Expenses', 'p. 2'),
    step('representative', 'Authorized representative', 'p. 2'),
    step('documents', 'Supporting documents', 'p. 3'),
    review,
    step('sign', 'Sign and submit', 'pp. 2, 4–6'),
  ],
}

export const INCOME_TYPES = ['Social Security', 'SSI', 'Pension', 'Veteran’s Benefits', 'Workers’ Compensation', 'Wages', 'Other']
const RACES = ['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Native Hawaiian or Other Pacific Islander', 'White']
const MARITAL = ['Single', 'Married', 'Separated', 'Divorced', 'Widowed']
const NOTICE_FORMATS = ['Large Print', 'Data CD', 'Audio CD', 'Braille, if you assert that none of the other alternative formats will be equally effective for you.']

export const VOLUNTARY = 'Your answer is voluntary, and it will not affect your eligibility or benefit amount.'
const YES = 'Yes'
const NO = 'No'
const is = (key: string, value = YES) => (answers: Answers) => answers[key] === value
const input = (key: string, label: string, extra?: Omit<Question, 'key' | 'label'>): Question => ({ key, label, ...extra })
const yes = (key: string, label: string, demo = NO, when?: Question['when']): Question =>
  input(key, label, { type: 'yesno', required: true, demo, when })
const follow = (key: string, label: string, parent: string, type?: Question['type']): Question =>
  input(key, label, { type, required: true, when: is(parent) })

const address = (route: SnapRoute): Question[] => [
  yes('noAddress', 'I do not have a permanent address'),
  input('street', route === 'standard' ? 'Residence Address' : 'Home Address (Street, Apt #)', { required: true, when: is('noAddress', NO) }),
  ...(route === 'standard' ? [input('apt', 'Apt.#', { when: is('noAddress', NO) })] : []),
  input('city', 'City', { required: true, when: is('noAddress', NO) }),
  input('state', 'State', { required: true, when: is('noAddress', NO) }),
  input('zip', 'Zip Code', { required: true, when: is('noAddress', NO) }),
  input('mailing', 'Mailing Address (if different)', { help: route === 'simplified' ? 'Include the street, apartment, city, state, and ZIP code.' : undefined }),
  ...(route === 'standard' ? [
    input('mailingApt', 'Apt.#', { when: (a) => Boolean(a.mailing?.trim()) }),
    input('mailingCity', 'City', { when: (a) => Boolean(a.mailing?.trim()), required: true }),
    input('mailingZip', 'Zip Code', { when: (a) => Boolean(a.mailing?.trim()), required: true }),
  ] : []),
]

export function aboutQuestions(route: SnapRoute, initial: boolean): Question[] {
  const standard = route === 'standard'
  const name = input('name', standard ? 'Legal Name' : 'Your Name (last, first, MI)', { required: true })
  const filing = input('filingType', 'Are You: Applying or Recertifying', {
    type: 'choices', options: ['Applying', 'Recertifying'], required: true, demo: 'Applying',
  })
  const mode = input('filingMode', 'How would you like to file today?', {
    type: 'choices', options: ['Complete application', 'File now'], required: true, demo: 'Complete application',
    when: is('filingType', 'Applying'),
    help: 'You can establish a filing date with your name, address if you have one, and signature. You can complete the rest later.',
  })
  if (initial) return [filing, mode, name, ...address(route).filter(({ key }) => !key.startsWith('mailing'))]
  return [
    filing, mode, name,
    ...(standard ? [input('alias', 'Known by Any Other Name', { demo: 'Maria Alvarez' })] : []),
    input('phone', standard ? 'Telephone Number' : 'Daytime Phone Number(s) (with area code)', { type: 'tel', demo: '(555) 014-4821' }),
    ...(standard ? [input('otherPhone', 'Other phone where you can be reached:', { type: 'tel' })] : [
      input('person.self.ssn', 'SSN', { type: 'ssn', help: 'Enter a fictional value for the demo. Slate only shares the last four digits.' }),
      input('person.self.dob', 'Date of Birth', { type: 'date', required: true }),
    ]),
    ...address(route),
    ...(standard ? [
      input('noticeLanguage', 'Do you want to receive notices in:', {
        type: 'choices', options: ['Spanish and English', 'English Only'], demo: 'English Only',
      }),
    ] : [
      input('person.self.ethnicity', 'Ethnicity: Hispanic or Latino?', {
        type: 'yesno',
        help: 'This information is collected to ensure that everyone is treated fairly. ' + VOLUNTARY,
      }),
      input('person.self.race', 'Race: (check all that apply)', { type: 'checks', options: RACES, help: VOLUNTARY }),
      input('person.self.language', 'Spoken Language: Please tell us the language that you speak', { demo: 'English' }),
      yes('citizen', 'Are you a U.S. citizen:', YES),
      yes('nyResident', 'Are you a resident of New York State?', YES),
      input('county', 'Which County do you live in?', { when: is('noAddress', NO), demo: 'Lakeview County' }),
      input('accommodations', 'Do you have a special situation? (Check all that apply to you.)', {
        type: 'checks', options: ['Physical/Mental Impairment', 'Hearing Impaired', 'Visually Impaired', 'Interpreter Required', 'Sign Language Required', 'Other'],
      }),
      input('accommodationOther', 'Other:', { when: (a) => (a.accommodations ?? '').split('|').includes('Other'), required: true }),
      yes('helped', 'Did someone help you complete this form?'),
      follow('helperName', 'Name of person assisting you:', 'helped'),
      follow('helperPhone', 'Their phone number with area code:', 'helped', 'tel'),
    ]),
    yes('alternativeNotice', 'If you are blind or seriously visually impaired, would you like to receive written notices in an alternative format?'),
    input('noticeFormat', standard ? 'If Yes, check the type of format you would like:' : 'If yes, check the type of format you would like:', {
      type: 'checks', options: NOTICE_FORMATS, when: is('alternativeNotice'), required: true,
    }),
    yes('applicantDisability', 'Do you have a disability?', route === 'simplified' ? YES : NO),
  ]
}

export const standardHousehold = [
  yes('citizen', 'Are you and is everyone living with you a US citizen?', YES),
  input('noncitizen', 'If No, who is not a citizen?', { when: is('citizen', NO), required: true }),
  yes('otherBenefits', 'Are you or is anyone in your household applying for or receiving SNAP or Temporary Assistance in another place?'),
  yes('veteran', 'Are you or is anyone living with you a veteran?'),
  follow('veteranWho', 'If Yes, who', 'veteran'),
  yes('institution', 'Do you or does anyone live in a drug or alcohol treatment center, State-certified group living facility or State-certified supervised/supportive apartment?'),
]

export function personQuestions(route: SnapRoute, id: string): Question[] {
  const key = (name: string) => `person.${id}.${name}`
  const self = id === 'self'
  if (route === 'simplified') return self ? [] : [
    input(key('name'), 'Name (last, first, MI):', { required: true }),
    input(key('ssn'), 'SSN:', { type: 'ssn' }),
    input(key('dob'), 'Date of Birth:', { type: 'date', required: true }),
    input(key('sex'), 'Sex:', { type: 'choices', options: ['Male', 'Female', 'X'] }),
    input(key('otherIdentity'), 'Different Identity:'),
    input(key('language'), 'Language Spoken:', { demo: 'English' }),
  ]
  return [
    ...(self ? [] : [
      input(key('name'), 'First Name, MI, Last Name', { required: true, help: 'Enter first name, middle initial, and last name in that order.' }),
      yes(key('applying'), 'Is this person applying?', YES),
      input(key('relationship'), 'Relationship to you', { required: true }),
      yes(key('food'), 'Do you buy and/or prepare food with this person?', YES),
    ]),
    input(key('ssn'), 'Social Security Number (SSN) of applying member (If none, write “NONE”)', {
      type: 'ssn', when: self ? undefined : is(key('applying')),
    }),
    input(key('dob'), 'Date of Birth', { type: 'date', required: true }),
    input(key('marital'), 'Marital Status', { type: 'choices', options: MARITAL }),
    input(key('sex'), 'Sex M, F Or X', { type: 'choices', options: ['M', 'F', 'X'] }),
    input(key('ethnicity'), 'Hispanic or Latino?', { type: 'yesno', help: VOLUNTARY }),
    input(key('race'), 'Enter Y (Yes) or N (No) for each race*', {
      type: 'checks', options: ['I – Native American or Alaskan Native', 'A – Asian', 'B – Black or African American', 'P – Native Hawaiian or Pacific Islander', 'W – White'],
      help: 'The provision of this information is voluntary. It will not affect the eligibility of the persons applying or the level of benefits received. The reason for this information is to ensure that program benefits are distributed without regard to race, color or national origin.',
    }),
  ]
}

export const standardIncome = [
  yes('care', 'Do you or does anyone living with you have child/dependent care costs related to employment or training?'),
  follow('careWho', 'If Yes, who', 'care'),
  follow('careAmount', 'Amount paid', 'care', 'money'),
  follow('careFrequency', 'How often paid (e.g., weekly, monthly)', 'care'),
  yes('incomeChanged', 'Have you or has anyone living with you changed or quit jobs or reduced any form of income in the last 30 days – including reduced work hours or income?'),
  yes('potentialIncome', 'Do you or does anyone living with you have any potential income that has not yet been received?'),
  follow('potentialIncomeDetails', 'If Yes, explain on Page 9.', 'potentialIncome', 'memo'),
  yes('strike', 'Are you or is anyone living with you participating in a strike?'),
  follow('strikeWho', 'If Yes, who', 'strike'),
  yes('fosterAge18', 'Were you or anyone living with you in foster care on your 18th birthday?'),
  yes('boarder', 'Are you or is anyone living with you a boarder, foster child, or foster adult?'),
  input('boarderKind', 'If Yes, check B for boarder or F for foster and write their name.', {
    type: 'choices', options: ['B', 'F'], when: is('boarder'), required: true,
  }),
  follow('boarderName', 'Name:', 'boarder'),
]

export function incomeQuestions(route: SnapRoute, id: string): Question[] {
  const standard = route === 'standard'
  const prefix = `income.${id}.`
  return [
    input(prefix + 'recipient', standard ? 'Name of Person Receiving Income' : 'Name of Person Who Receives Income', { required: true }),
    input(prefix + 'source', standard ? 'Source of Income' : 'Type of Income', {
      required: true, ...(standard ? {} : { type: 'choices', options: INCOME_TYPES }),
    }),
    ...(standard ? [input(prefix + 'hours', 'Hours Worked Per Month', { type: 'whole' })] : []),
    input(prefix + 'frequency', standard ? 'How Often is it Received? (for example, weekly, bi-weekly, monthly)' : 'Frequency of Income', { required: true }),
    input(prefix + 'amount', standard ? 'Gross Amount Received Before Deductions' : 'Amount of Income', { type: 'money', required: true }),
  ]
}

export const resources = [
  input('cash', 'How much money does everyone in your household have? (For example, on your person; in your home, in checking and savings accounts, or other locations, including jointly held accounts)', {
    type: 'money', demo: '240.00',
  }),
  input('cashOwner', 'Belongs to', { when: (a) => Number(a.cash) > 0, demo: 'Maria Elena Alvarez' }),
  yes('assets', 'Other financial assets? (For example, stocks, bonds, retirement accounts, savings bonds, mutual funds, IRAs, trust funds, money market certificates)'),
  follow('assetAmount', 'If Yes, amount', 'assets', 'money'),
  follow('assetType', 'Type', 'assets'),
  follow('assetOwner', 'Owner', 'assets'),
  yes('property', 'Do you or anyone applying own any property including your own home?'),
  follow('propertyDetails', 'If yes, list property', 'property'),
  follow('propertyOwner', 'Owner', 'property'),
  yes('transfer', 'Has anyone applying sold, given away or transferred cash or property in the last three months to qualify for SNAP?'),
]

export function vehicleQuestions(id: string): Question[] {
  const prefix = `vehicle.${id}.`
  return [
    input(prefix + 'year', 'Year', { type: 'whole', required: true }),
    input(prefix + 'make', 'Make', { required: true }),
    input(prefix + 'model', 'Model', { required: true }),
    input(prefix + 'owner', 'Owner', { required: true }),
  ]
}

export function educationQuestions(id: string, applying: boolean): Question[] {
  const prefix = `person.${id}.`
  return [
    ...(applying ? [
      input(prefix + 'education', 'Highest Level of Education', {
        type: 'choices', options: ['0 – Less than a high school diploma or equivalency', '1 – High school diploma or high school equivalency diploma', '2 – Associates Degree (2-year college degree)', '3 – Bachelor’s degree (4-year college degree)', '4 – Graduate degree (Master’s or higher)', '5 – Completion of an Individualized Education Plan (IEP)', '8 – Unknown'],
        demo: '1 – High school diploma or high school equivalency diploma', help: 'Voluntary',
      }),
      input(prefix + 'grade', 'Highest School Grade Completed', {
        type: 'whole', when: (a) => a[prefix + 'education']?.startsWith('0') ?? false, help: 'Voluntary',
      }),
    ] : []),
    input(prefix + 'language', 'What is the Individual’s primary language spoken?', { demo: 'English', help: 'Voluntary' }),
  ]
}

export const standardHousing = [
  input('living', 'Check all the descriptions that apply to your household:', {
    type: 'checks', options: ['Own home or paying for home', 'Renting', 'Migrant/seasonal farmworker', 'No permanent residence', 'Live with relatives or friends'], demo: 'Renting',
  }),
  input('rent', 'Monthly rent or mortgage payment', { type: 'money', demo: '1175.00' }),
  input('homeTax', 'Tax on home per year', { type: 'money' }),
  input('homeInsurance', 'Insurance on home per year', { type: 'money' }),
  yes('heat', 'Pay separately for Heat?'),
  input('heatType', 'If yes, specify type of heating:', { type: 'checks', options: ['Gas', 'Electric', 'Oil', 'Wood', 'Coal', 'Propane', 'Other'], when: is('heat'), required: true }),
  input('heatOther', 'Other (list)', { when: (a) => a.heat === YES && (a.heatType ?? '').split('|').includes('Other'), required: true }),
  input('heatCompany', 'Heat Co. Name', { when: is('heat') }),
  input('heatAccount', 'Heat Co. Acct. No.', { when: is('heat') }),
  yes('cooling', 'Pay for air conditioning, either in your electric bill or as a separate fee?'),
  input('utilities', 'Pay separately for utilities (other than heating/cooling)?', {
    type: 'yesno', required: true, demo: YES,
    help: '(for example, lights, cooking gas, garbage/trash, water, initial installation of utilities).',
  }),
  yes('expensePaid', 'Does anyone else pay any of these expenses for you (some examples are Section 8 or other subsidy program)?'),
  follow('expensePaidWho', 'If yes, who pays what?', 'expensePaid'),
  yes('support', 'Are you or is anyone living with you paying legally obligated child support?'),
  follow('supportWho', 'If yes, who', 'support'),
  follow('supportChildren', 'Name(s) of child(ren) support is being paid for', 'support'),
  follow('supportAmount', 'Payment amount', 'support', 'money'),
  follow('supportFrequency', 'Frequency of payments (for example, weekly, bi-weekly, monthly)', 'support'),
]

export const simplifiedExpenses = [
  yes('care', 'Do you pay for dependent care expenses?'),
  yes('medicalBills', 'Do you pay for any other medical expenses such as prescriptions, over-the-counter medications, diabetic supplies, eyeglasses, dental expenses, hearing aid, etc.?', YES),
  input('rent', 'How much do you pay for your rent or mortgage each month?', { type: 'money', demo: '1175.00' }),
]

export const simplifiedUtilities = [
  yes('heat', 'I pay to heat my home (oil, gas, electricity or propane, etc.) or share heating costs with others.'),
  yes('cooling', 'I have an air conditioner that I use in the summer, and I pay for electricity or share the cost with others.'),
  yes('coolingFee', 'I have an air conditioner that I use in the summer, and I pay a fee to use it.'),
  yes('utilities', 'I pay for electricity or gas or share this cost with others.', YES),
  yes('phoneService', 'I pay for phone service, including cell phone service (not a pre-paid phone).', YES),
]

export const circumstances = [
  yes('olderOrDisabled', 'Are you, and/or anyone living with you, disabled or at least age 60?'),
  follow('olderOrDisabledWho', 'If yes, who', 'olderOrDisabled'),
  yes('medicalBills', 'If so, does such person have medical bills?', NO, is('olderOrDisabled')),
  input('medicalDetails', 'If yes, list on page 9 what they are for, how much and who is responsible for payment.', {
    type: 'memo', required: true, when: (a) => a.olderOrDisabled === YES && a.medicalBills === YES,
  }),
  yes('spenddown', 'Are you, and/or anyone living with you, on Medicaid with a spenddown?'),
  follow('spenddownWho', 'If yes, who', 'spenddown'),
  follow('spenddownAmount', 'Amount', 'spenddown', 'money'),
  yes('schoolTeen', 'Are you or anyone living with you (16 or 17 years of age) enrolled in school or training?'),
  follow('schoolTeenWho', 'If yes, who', 'schoolTeen'),
  follow('schoolTeenName', 'Name of School/Training Program', 'schoolTeen'),
  yes('schoolAdult', 'Are you or anyone living with you, between the ages of 18 and 49 years of age, attending a school or training program (above High School)?'),
  follow('schoolAdultWho', 'If yes, who?', 'schoolAdult'),
  follow('schoolAdultName', 'Name of School/Training program', 'schoolAdult'),
  yes('schoolFullTime', 'Full Time (FT)', NO, is('schoolAdult')),
  yes('schoolIncome', 'Income', NO, is('schoolAdult')),
  yes('schoolExpenses', 'Expenses', NO, is('schoolAdult')),
]

export const adultCircumstances = [
  yes('pregnant', 'Are pregnant?'),
  follow('pregnantWho', 'If yes, who', 'pregnant'),
  yes('workLimit', 'Have any medical conditions that limit their ability to work or the type of work that they can perform?'),
  follow('workLimitWho', 'If yes, who', 'workLimit'),
]

const otherPrompts = [
  ['probationPursuit', 'Are you or is anyone living with you violating a condition of probation or parole or fleeing to avoid prosecution, custody or confinement for a felony and actively being pursued by law enforcement?'],
  ['probationCourt', 'Are you or is anyone living with you in violation of probation or parole according to a court?'],
  ['disqualified', 'Have you or has anyone living with you ever been disqualified from receiving SNAP because of fraud or intentional program violation?'],
  ['trading', 'Have you or has anyone living with you been convicted of trading SNAP benefits for firearms, ammunition or explosives, or drugs after September 22, 1996?'],
  ['selling', 'Have you or has anyone living with you been convicted of buying or selling SNAP benefits for a combined amount of $500 or more, after September 22, 1996?'],
  ['duplicate', 'Have you or has anyone living with you been convicted of fraudulently receiving duplicate SNAP benefits in any State after September 22, 1996?'],
]
export const other = otherPrompts.flatMap(([key, label]) => [yes(key, label), follow(key + 'Who', 'If yes, who', key)])

export const recertificationChanges = [
  input('changes', 'If you are recertifying for SNAP, list on Page 9 what has changed since your last application or recertification (such as moved, had a baby, someone moved in or out of your household).', {
    type: 'memo',
    when: is('filingType', 'Recertifying'),
    demo: 'Monthly rent increased from $1,100.00 to $1,175.00; household members and part-time employment are unchanged.',
  }),
]

export const additionalQuestions = (id: string) => [
  input(`additional.${id}.who`, 'Who:'),
  input(`additional.${id}.explanation`, 'Explanation:', { type: 'memo', required: true }),
]

export function representativeQuestions(route: SnapRoute): Question[] {
  return [
    ...(route === 'standard' ? [
      yes('helped', 'Did someone help you complete this form?'),
      follow('helperName', 'Name', 'helped'),
      follow('helperAddress', 'Address', 'helped'),
      input('helperPhone', 'Phone', { type: 'tel', when: is('helped') }),
    ] : []),
    yes('representative', 'Would you like to authorize someone to act as your representative?'),
    follow('representativeName', 'Name', 'representative'),
    follow('representativeAddress', 'Address', 'representative'),
    follow('representativePhone', 'Phone', 'representative', 'tel'),
    input('ebt', 'Check this box if you want your authorized representative to get an EBT card to buy food for you.', {
      type: 'check', when: is('representative'),
    }),
    yes('representativeApplying', 'Is the authorized representative applying on behalf of the household?', NO, is('representative')),
    yes('representativeInstitution', 'Does the SNAP household reside in an institution?', NO,
      (a) => a.representative === YES && a.representativeApplying === YES),
    yes('writtenDesignation', 'Has the authorized representative already been designated by the household in writing?', NO,
      (a) => a.representative === YES && a.representativeApplying === YES && a.representativeInstitution === NO),
  ]
}

export const CERTIFICATION = {
  standard: 'CERTIFICATION: I have read and understand the notices above. I understand and agree to the terms, authorizations and consents above. I swear and/or affirm under the penalties of perjury that the information I have given or will give to the local Social Services district is correct. Your signature is required below to complete the application process.',
  simplified: 'Certification: By signing this application, I hereby certify under penalty of perjury that I have read (or have had read to me) and I understand and agree to the “Rights and Responsibilities” described on pages 4 – 6 of this application, and the answers in this application and any additional document I provide to the Department in the future are accurate and complete to the best of my knowledge. I have read the SNAP Penalty Warning in my primary language, have had it read to me or have had it interpreted for me. I also certify that all members of my SNAP household requesting SNAP benefits are either U.S. citizens or noncitizens in satisfactory immigration status.',
}

export function signatureQuestions(route: SnapRoute, initial: boolean, answers: Answers): Question[] {
  const filing = [
    input('filingSignature', route === 'standard' ? 'APPLICANT/REPRESENTATIVE SIGNATURE' : 'Applicant Signature:', {
      required: true,
      help: route === 'standard'
        ? 'We must accept your application if, at a minimum, it contains your name, address (if you have one), and signature in this box.'
        : undefined,
    }),
    input('filingDate', route === 'standard' ? 'DATE SIGNED' : 'Date:', { type: 'date', required: true }),
  ]
  if (initial) return filing

  const representative = answers.representative === YES
  const representativeOnly = representative && answers.representativeApplying === YES &&
    (answers.representativeInstitution === YES || answers.writtenDesignation === YES)
  return [
    ...(route === 'standard' && answers.filingType === 'Applying' ? filing : []),
    input('certification', 'I agree to the certification above.', { type: 'check', required: true }),
    ...(!representativeOnly ? [
      input('applicantSignature', route === 'standard' ? 'APPLICANT SIGNATURE (or Responsible Adult Household Member)' : 'Applicant Signature:', { required: true }),
      input('applicantDate', route === 'standard' ? 'DATE SIGNED' : 'Date:', { type: 'date', required: true }),
    ] : []),
    ...(representative ? [
      input('representativeSignature', route === 'standard' ? 'Authorized Representative SIGNATURE' : 'Authorized Representative Signature:', { required: true }),
      input('representativeDate', route === 'standard' ? 'DATE SIGNED' : 'Date:', { type: 'date', required: true }),
    ] : []),
  ]
}
