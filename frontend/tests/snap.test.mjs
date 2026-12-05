import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildSubmission, createDraft, documentName, getEvidence, getSectionFields,
  getSectionGroups, getSteps, getView, suggestSimplified, validateStep,
} from '../src/gov/snap/model.ts'

const records = {
  identity: { full_name: 'Maria Elena Alvarez', date_of_birth: '1989-03-14', ssn_last4: '4821' },
  residency: { street: '1420 Juniper Ave Apt 3B', city: 'Lakeview', state: 'CO', zip: '80999' },
  household: { members: [{ name: 'Maria Alvarez', relationship: 'Self' }, { name: 'Sofia Alvarez', relationship: 'Daughter' }] },
  employment: { employer: 'Riverbend Grocery Co.' },
  income: { monthly_gross: 2150.01, pay_frequency: 'biweekly' },
}

test('both demo routes reach signing with exactly the applicable steps and unsigned fields', () => {
  for (const [route, count] of [['standard', 12], ['simplified', 8]]) {
    const draft = { ...createDraft(), route }
    const view = getView(draft, records, true)
    const steps = getSteps(draft)
    assert.equal(steps.length, count)
    for (const step of steps.slice(0, -1)) {
      assert.deepEqual(validateStep(step.id, draft, view), [], step.id)
    }
    assert.ok(validateStep('sign', draft, view).length > 0)
    assert.deepEqual(buildSubmission(draft, view).signatures, {})
    assert.equal(view.answers['income.slate.amount'], '2150.01')
    assert.equal(view.answers['income.slate.frequency'], 'Monthly')
    assert.equal(view.verified['income.slate.recipient'], undefined)
    assert.equal(view.verified['person.self.ssn'], undefined)
    assert.equal(view.answers['person.self.ssn'], '000-00-4821')
    assert.ok(view.demoFields.has('person.self.ssn'))
    for (const item of getEvidence(draft, view)) {
      assert.ok(item.verified || documentName(draft, view, item), `missing evidence state for ${item.key}`)
    }
  }
})

test('partial consent and reconnect recompute exact verified fields and preserve manual answers', () => {
  const draft = createDraft()
  draft.answers.name = 'Manual Name'
  draft.answers.phone = '555-0100'
  const full = getView(draft, records, true)
  assert.equal(full.answers.name, 'Maria Elena Alvarez')
  assert.equal(full.answers.phone, '555-0100')
  assert.ok(full.rows.person.includes('slate-1'))

  const partial = getView(draft, { income: records.income }, false)
  assert.equal(partial.answers.name, 'Manual Name')
  assert.equal(partial.answers.phone, '555-0100')
  assert.equal(partial.answers.city, undefined)
  assert.equal(partial.answers.rent, undefined)
  assert.equal(partial.rows.person.length, 1)
  assert.equal(partial.answers['income.slate.source'], 'Wages')
  assert.equal(partial.answers['person.self.ssn'], undefined)
})

test('printed form stems, recertification autofill, and choice/date validation', () => {
  const std = createDraft()
  std.answers.filingType = 'Recertifying'
  const stdView = getView(std, records, true)
  assert.ok(stdView.answers.changes?.length > 0)
  const circTitles = getSectionGroups('circumstances', std, stdView).map((g) => g.title)
  assert.ok(circTitles.includes('Are there adults in the household age 16 and older (including the applicant) who:'))
  const otherTitles = getSectionGroups('other', std, stdView).map((g) => g.title)
  assert.ok(otherTitles.includes('Answer these questions:'))

  const simp = { ...createDraft(), route: 'simplified' }
  const simpView = getView(simp, records, true)
  assert.equal(simpView.answers.nyResident, 'Yes')
  const expTitles = getSectionGroups('housing', simp, simpView).map((g) => g.title)
  assert.ok(expTitles.includes('Do you pay for any of the following:'))

  simp.rows.income = ['manual-1']
  simp.answers['income.manual-1.recipient'] = 'Maria Elena Alvarez'
  simp.answers['income.manual-1.source'] = 'Babysitting'
  simp.answers['income.manual-1.frequency'] = 'Weekly'
  simp.answers['income.manual-1.amount'] = '120.00'
  assert.ok(validateStep('income', simp, getView(simp)).some((e) => e.fieldId === 'income.manual-1.source'))

  simp.signatures = { certification: 'Yes', applicantSignature: 'Maria Elena Alvarez', applicantDate: '2026-02-30' }
  assert.ok(validateStep('sign', simp, simpView).some((e) => e.fieldId === 'applicantDate'))
})

test('source questions, conditional follow-ups and SSN privacy', () => {
  const draft = createDraft()
  draft.answers['person.self.dob'] = '1966-12-05'
  const now = '2026-12-05'
  assert.equal(suggestSimplified(getView(draft), now), true)
  assert.equal(suggestSimplified(getView(draft), '2026-12-04'), false)
  draft.answers.support = 'No'
  draft.answers.supportAmount = '200'
  const view = getView(draft)
  const labels = getSectionFields('housing', draft, view).map(({ label }) => label)
  assert.ok(labels.includes('Are you or is anyone living with you paying legally obligated child support?'))
  assert.equal(buildSubmission(draft, view).answers.supportAmount, undefined)
  assert.ok(!getSectionFields('household', draft, view).some(({key}) => key === 'person.self.otherIdentity'))
})

test('minimum filing requires only filing details and a dated signature', () => {
  const draft = createDraft()
  draft.answers = { filingType: 'Applying', filingMode: 'File now', name: 'Demo Applicant', noAddress: 'Yes', phone: '555-0100' }
  draft.signatures = { filingSignature: 'Demo Applicant', filingDate: '2026-12-04' }
  const view = getView(draft)
  assert.deepEqual(getSteps(draft).map(({ id }) => id), ['about', 'review', 'sign'])
  assert.deepEqual(validateStep('about', draft, view), [])
  assert.deepEqual(validateStep('sign', draft, view), [])
  const payload = buildSubmission(draft, view)
  assert.equal(payload.filing_stage, 'initial')
  assert.equal(payload.answers.phone, undefined)
  draft.answers.filingType = 'Recertifying'
  assert.equal(getSteps(draft).length, 12)
})

test('representative signing requires both parties unless the form provides an exception', () => {
  const draft = { ...createDraft(), route: 'simplified' }
  draft.answers.representative = 'Yes'
  draft.answers.representativeApplying = 'Yes'
  draft.signatures = { certification: 'Yes', representativeSignature: 'Demo Representative', representativeDate: '2026-12-04' }
  let view = getView(draft)
  assert.ok(validateStep('sign', draft, view).some(({ fieldId }) => fieldId === 'applicantSignature'))
  draft.answers.writtenDesignation = 'Yes'
  view = getView(draft)
  assert.deepEqual(validateStep('sign', draft, view), [])
})
