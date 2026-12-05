import type { AgencyData, ScopeId } from '../../api.ts'
import {
  aboutQuestions, additionalQuestions, adultCircumstances, circumstances, educationQuestions, FORMS,
  incomeQuestions, other, personQuestions, recertificationChanges, representativeQuestions, resources,
  signatureQuestions, simplifiedExpenses, simplifiedUtilities, standardHousehold, standardHousing,
  standardIncome, STEPS, vehicleQuestions,
} from './questions.ts'
import type { Answers, Question, SnapRoute, StepId } from './questions.ts'

const VERSION = 'snap-v1'
type RowType = 'person' | 'income' | 'vehicle' | 'additional'
type Rows = Record<RowType, string[]>

export interface SnapDraft {
  route: SnapRoute
  answers: Answers
  rows: Rows
  documents: Answers
  signatures: Answers
}

export interface SnapView {
  answers: Answers
  rows: Rows
  verified: Partial<Record<string, ScopeId>>
  demoFields: Set<string>
  demo: boolean
  last4?: string
  data: AgencyData
}

export function createDraft(): SnapDraft {
  return {
    route: 'standard', answers: {},
    rows: { person: ['self'], income: [], vehicle: [], additional: [] },
    documents: {}, signatures: {},
  }
}

export function isInitial(draft: SnapDraft) {
  return draft.answers.filingType === 'Applying' && draft.answers.filingMode === 'File now'
}

export function getSteps(draft: SnapDraft) {
  const steps = STEPS[draft.route]
  return isInitial(draft) ? steps.filter(({ id }) => id === 'about' || id === 'review' || id === 'sign') : steps
}

export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function isValidIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(y, m - 1, d))
  return parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d
}

export function ageAt(dob: string | undefined, today = localToday()) {
  if (!dob || !isValidIsoDate(dob) || dob > today) return undefined
  return Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0)
}

export function suggestSimplified(view: SnapView, today?: string) {
  return view.answers.applicantDisability === 'Yes' || (ageAt(view.answers['person.self.dob'], today) ?? 0) >= 60
}

const asText = (value: unknown) => typeof value === 'string' ? value.trim() : ''
const normalizedName = (value: string) => value.toLowerCase().trim().replace(/\s+/g, ' ')

function getRoster(draft: SnapDraft, data: AgencyData) {
  const roster = data.household?.members
  const records = Array.isArray(roster) ? roster : []
  const added = new Set<string>()
  return records.flatMap((record, index) => {
    const name = asText(record?.name)
    const relationship = asText(record?.relationship)
    if (!name || relationship.toLowerCase() === 'self') return []
    const matched = draft.rows.person.find((id) => id !== 'self' && !added.has(id) &&
      normalizedName(draft.answers[`person.${id}.name`] ?? '') === normalizedName(name))
    const id = matched ?? `slate-${index}`
    added.add(id)
    return [{ id, name, relationship }]
  })
}

export function getView(draft: SnapDraft, data: AgencyData = {}, demo = false): SnapView {
  const answers = { ...draft.answers }
  const rows: Rows = { ...draft.rows }
  const verified: SnapView['verified'] = {}
  const demoFields = new Set<string>()
  const view: SnapView = { answers, rows, verified, demoFields, demo, data }

  function fill(key: string, value: unknown, scope: ScopeId) {
    const text = asText(value)
    if (!text) return
    answers[key] = text
    verified[key] = scope
  }

  fill('name', data.identity?.full_name, 'identity')
  fill('person.self.dob', data.identity?.date_of_birth, 'identity')
  if (/^\d{4}$/.test(asText(data.identity?.ssn_last4))) view.last4 = asText(data.identity?.ssn_last4)

  const address = asText(data.residency?.street)
  if (address) {
    fill('noAddress', 'No', 'residency')
    const parts = draft.route === 'standard' ? address.match(/^(.+?)\s+Apt\.?\s*#?\s*(\S+)$/i) : null
    fill('street', parts?.[1] ?? address, 'residency')
    fill('apt', parts?.[2], 'residency')
  }
  for (const key of ['city', 'state', 'zip']) fill(key, data.residency?.[key], 'residency')

  const roster = getRoster(draft, data)
  rows.person = [...new Set([...draft.rows.person, ...roster.map(({ id }) => id)])]
  for (const { id, name, relationship } of roster) {
    fill(`person.${id}.name`, name, 'household')
    fill(`person.${id}.relationship`, relationship, 'household')
  }

  const monthly = data.income?.monthly_gross
  const employer = asText(data.employment?.employer)
  const hasPayroll = typeof monthly === 'number' && Number.isFinite(monthly) && monthly >= 0
  if (hasPayroll || (draft.route === 'standard' && employer)) {
    rows.income = ['slate', ...draft.rows.income]
    if (answers['income.slate.recipient'] === undefined && answers.name) {
      answers['income.slate.recipient'] = answers.name
      if (demo) demoFields.add('income.slate.recipient')
    }
    if (draft.route === 'standard' && employer) {
      fill('income.slate.source', employer, 'employment')
    } else {
      fill('income.slate.source', 'Wages', 'income')
    }
    if (hasPayroll) {
      fill('income.slate.amount', monthly.toFixed(2), 'income')
      fill('income.slate.frequency', 'Monthly', 'income')
    }
  }
  if (!demo) return view

  function defaultDemo(key: string, value: string) {
    if (answers[key] !== undefined) return
    answers[key] = value
    demoFields.add(key)
  }
  defaultDemo('person.self.ssn', view.last4 ? `000-00-${view.last4}` : '000-00-4821')
  for (const { id, name } of roster) {
    const sample = {
      'Sofia Alvarez': { dob: '2017-06-12', ssn: '000-00-6124', sex: draft.route === 'standard' ? 'F' : 'Female' },
      'Mateo Alvarez': { dob: '2020-02-08', ssn: '000-00-2083', sex: draft.route === 'standard' ? 'M' : 'Male' },
    }[name]
    if (sample) {
      defaultDemo(`person.${id}.dob`, sample.dob)
      defaultDemo(`person.${id}.ssn`, sample.ssn)
      defaultDemo(`person.${id}.sex`, sample.sex)
      if (draft.route === 'standard') defaultDemo(`person.${id}.marital`, 'Single')
    }
  }
  defaultDemo('person.self.sex', draft.route === 'standard' ? 'F' : 'Female')
  if (draft.route === 'standard') {
    defaultDemo('person.self.marital', 'Single')
    if (rows.income.includes('slate')) defaultDemo('income.slate.hours', '88')
  }

  // Visit the questions in display order so follow-ups see their parent answers.
  for (const { id } of STEPS[draft.route]) {
    if (id === 'sign') continue
    for (const question of getSectionFields(id, draft, view, false)) {
      if (question.demo !== undefined && (!question.when || question.when(answers))) {
        defaultDemo(question.key, question.demo)
      }
    }
  }
  return view
}

export interface QuestionGroup {
  title?: string
  fields: Question[]
  rowType?: RowType
  rowId?: string
}

export function getSectionGroups(id: StepId, draft: SnapDraft, view: SnapView, visible = true): QuestionGroup[] {
  const { route } = draft
  const { answers, rows } = view
  const standard = route === 'standard'
  const groups: QuestionGroup[] = []
  const add = (fields: Question[], title?: string, rowType?: RowType, rowId?: string) => {
    const active = visible ? fields.filter((q) => !q.when || q.when(answers)) : fields
    if (active.length) groups.push({ fields: active, title, rowType, rowId })
  }
  const personTitle = (person: string, index: number) =>
    (person === 'self' ? answers.name : answers[`person.${person}.name`]) || (person === 'self' ? 'Applicant' : `Household member ${index}`)

  switch (id) {
    case 'about':
      add(aboutQuestions(route, isInitial(draft)))
      break
    case 'household':
      rows.person.forEach((person, index) => add(personQuestions(route, person), personTitle(person, index), 'person', person))
      if (standard) add(standardHousehold, 'Household circumstances')
      break
    case 'income':
      rows.income.forEach((income, index) => add(incomeQuestions(route, income), `Income ${index + 1}`, 'income', income))
      if (standard) add(standardIncome, 'Income and household questions')
      break
    case 'resources':
      add(resources)
      rows.vehicle.forEach((vehicle, index) => add(vehicleQuestions(vehicle), `Vehicle ${index + 1}`, 'vehicle', vehicle))
      break
    case 'education':
      rows.person.forEach((person, index) => {
        if ((ageAt(answers[`person.${person}.dob`]) ?? 0) >= 16) {
          add(educationQuestions(person, person === 'self' || answers[`person.${person}.applying`] === 'Yes'), personTitle(person, index))
        }
      })
      break
    case 'housing':
      if (standard) {
        add(standardHousing)
      } else {
        add(simplifiedExpenses)
        add(simplifiedUtilities, 'Do you pay for any of the following:')
      }
      break
    case 'circumstances':
      add(circumstances)
      add(adultCircumstances, 'Are there adults in the household age 16 and older (including the applicant) who:')
      break
    case 'other':
      add(other, 'Answer these questions:')
      add(recertificationChanges)
      rows.additional.forEach((row, index) => add(additionalQuestions(row), `Additional information ${index + 1}`, 'additional', row))
      break
    case 'representative':
      add(representativeQuestions(route))
      break
    case 'sign':
      add(signatureQuestions(route, isInitial(draft), answers))
  }
  return groups
}

export function getSectionFields(id: StepId, draft: SnapDraft, view: SnapView, visible = true) {
  return getSectionGroups(id, draft, view, visible).flatMap(({ fields }) => fields)
}

export function validateStep(id: StepId, draft: SnapDraft, view: SnapView) {
  const values = id === 'sign' ? draft.signatures : view.answers
  return getSectionFields(id, draft, view).flatMap((field) => {
    const value = values[field.key]?.trim()
    let message = ''
    if (!value && field.required) message = field.type === 'check' ? 'Confirm the certification to continue.' : `Complete “${field.label}”.`
    if (value && field.type === 'choices' && field.options && !field.options.includes(value)) message = `Select an option for “${field.label}”.`
    if (value && field.type === 'money' && !/^\d+(\.\d{1,2})?$/.test(value)) message = 'Enter an amount using dollars and up to two decimal places.'
    if (value && field.type === 'whole' && !/^\d+$/.test(value)) message = 'Enter a whole number of zero or more.'
    if (value && field.type === 'ssn' && !/^(?:NONE|\d{9}|\d{3}-\d{2}-\d{4})$/i.test(value)) message = 'Enter a nine-digit demo SSN or NONE.'
    if (value && field.type === 'date' && !isValidIsoDate(value)) message = 'Enter a valid date.'
    if (value && field.key.endsWith('.dob') && ageAt(value) === undefined) message = 'Enter a birth date that is today or earlier.'
    return message ? [{ fieldId: field.key, message }] : []
  })
}

interface Evidence {
  key: string
  label: string
  example: string
  verified?: ScopeId
  sample?: string
}

export function getEvidence(draft: SnapDraft, view: SnapView): Evidence[] {
  if (isInitial(draft)) return []
  const { verified, rows } = view
  const { answers } = buildSubmission(draft, view)
  const items: Evidence[] = [
    { key: 'identity', label: 'Proof of identity', example: 'Driver license or another document showing your name', verified: verified.name, sample: 'demo-identity.pdf' },
  ]
  if (answers.noAddress !== 'Yes' && answers.street) items.push({
    key: 'residence', label: 'Proof of address', example: 'Lease, rent receipt, or utility bill', verified: verified.street, sample: 'demo-lease.pdf',
  })
  for (const id of rows.income) {
    const prefix = `income.${id}.`
    items.push({
      key: `income-${id}`, label: `Proof of income — ${answers[prefix + 'recipient'] || 'Household member'}`,
      example: 'Pay stubs, direct deposit statements, or an award letter', verified: verified[prefix + 'amount'], sample: 'demo-income.pdf',
    })
  }
  for (const id of rows.person) {
    const ssn = answers[`person.${id}.ssn`]
    const applying = id === 'self' || answers[`person.${id}.applying`] === 'Yes' ||
      (draft.route === 'simplified' && ssn !== undefined)
    if (applying && (!ssn || ssn.toUpperCase() === 'NONE')) {
      const name = id === 'self' ? answers.name : answers[`person.${id}.name`]
      items.push({ key: `ssn-${id}`, label: `Social Security number — ${name || 'Applicant'}`,
        example: 'Provide the full number or follow up with the agency if one is unavailable.' })
    }
  }
  if (answers.citizen === 'No') items.push({ key: 'status', label: 'Proof of noncitizen status', example: 'Proof of legal noncitizen status for applying household members' })
  if (answers.care === 'Yes') items.push({ key: 'care', label: 'Dependent care expenses', example: 'Provider receipts or statement', sample: 'demo-dependent-care.pdf' })
  if (answers.support === 'Yes') items.push({ key: 'support', label: 'Child support payments', example: 'Court documents and proof of payment' })
  if (answers.medicalBills === 'Yes') items.push({ key: 'medical', label: 'Medical expenses', example: 'Receipts for medical costs or insurance premiums', sample: 'demo-medical-receipts.pdf' })
  if (Number(answers.rent) > 0) items.push({ key: 'housing', label: 'Rent or mortgage payments', example: 'Lease, rent receipt, or mortgage statement', sample: 'demo-rent-receipt.pdf' })
  if (Number(answers.homeTax) > 0 || Number(answers.homeInsurance) > 0) items.push({ key: 'home-costs', label: 'Property taxes or homeowners insurance', example: 'Tax bill or insurance statement' })
  if (['heat', 'cooling', 'coolingFee', 'utilities', 'phoneService'].some((key) => answers[key] === 'Yes')) {
    items.push({ key: 'utilities', label: 'Utility expenses', example: 'Heating, electricity, gas, or phone bill', sample: 'demo-utilities.pdf' })
  }
  return items
}

export function documentName(draft: SnapDraft, view: SnapView, evidence: Evidence) {
  return draft.documents[evidence.key] ?? (view.demo ? evidence.sample : undefined) ?? ''
}

export function buildSubmission(draft: SnapDraft, view: SnapView) {
  const active = getSteps(draft).filter(({ id }) => id !== 'sign').flatMap(({ id }) => getSectionFields(id, draft, view))
  const pick = (fields: Question[], values: Answers) => Object.fromEntries(fields.flatMap(({ key }) => {
    const value = values[key]?.trim()
    return value ? [[key, value]] : []
  }))
  return {
    schema_version: VERSION,
    form_id: FORMS[draft.route].id,
    filing_stage: isInitial(draft) ? 'initial' : 'complete',
    answers: pick(active, view.answers),
    signatures: pick(getSectionFields('sign', draft, view), draft.signatures),
  }
}
