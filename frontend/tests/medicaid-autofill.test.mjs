import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applySlateDataToMedicaid,
  getActiveSteps,
  syncDerivedCollections,
  validateStep,
} from '../src/gov/medicaid/routing.ts'
import { buildDemoScenario, createInitialMedicaidState, DEMO_SCENARIOS } from '../src/gov/medicaid/types.ts'

const records = {
  identity: { full_name: 'Maria Elena Alvarez', date_of_birth: '1989-03-14', ssn_last4: '4821' },
  residency: { street: '1420 Juniper Ave Apt 3B', city: 'Lakeview', state: 'CO', zip: '80999' },
  household: { members: [
    { name: 'Maria Alvarez', relationship: 'Self' },
    { name: 'Sofia Alvarez', relationship: 'Daughter' },
    { name: 'Mateo Alvarez', relationship: 'Son' },
  ] },
  income: { monthly_gross: 2150.01 },
  tax: { tax_year: 2025 },
}

function assertUnsigned(state) {
  assert.equal(state.sectionJ.readTermsAndRights, false)
  assert.equal(state.sectionJ.suppCertificationAgreed, false)
  assert.equal(state.sectionJ.suppApplicantSignature, '')
  assert.equal(state.sectionJ.suppApplicantDate, '')
  assert.equal(state.sectionJ.suppSpouseSignature, '')
  assert.equal(state.sectionJ.suppSpouseDate, '')
  assert.equal(state.sectionJ.signedDigest, '')
  assert.ok(state.sectionJ.adultSignatures.length > 0)
  for (const signature of state.sectionJ.adultSignatures) {
    assert.equal(signature.signatureName, '')
    assert.equal(signature.dateSigned, '')
  }
}

test('the fully shared demo profile completes every active step before signing', () => {
  const { nextState, nextMeta } = applySlateDataToMedicaid(
    syncDerivedCollections(createInitialMedicaidState()), {}, records, 'standard_family',
  )

  for (const step of getActiveSteps(nextState)) {
    const errors = validateStep(step.id, nextState, nextMeta)
    if (step.id === 'sign_and_submit') {
      assert.ok(errors.length > 0)
    } else {
      assert.deepEqual(errors, [], step.id)
    }
  }
  assert.equal(nextState.sectionC.earnings.length, 1)
  assert.equal(nextState.sectionC.earnings[0].amountBeforeTaxes, '2150.01')
  assert.equal(nextState.householdMembers[0].ssn, '')
  assert.equal(nextState.householdMembers[0].ssnLast4Verified, '4821')
  assert.equal(Object.keys(nextState.sectionI.choices).length, 3)
  assert.ok(Object.values(nextState.sectionI.choices).every((choice) => choice.planName))
  assertUnsigned(nextState)
})

test('autofill preserves manual answers and supporting documents', () => {
  const draft = createInitialMedicaidState()
  draft.sectionA.primaryPhone = '555-0100'
  draft.sectionC.paysForCare = 'no'
  draft.sectionD.hasMedicare = 'yes'
  draft.documentUploads.dependent_care = 'my-receipt.pdf'

  const { nextState } = applySlateDataToMedicaid(draft, {}, records, 'standard_family')
  assert.equal(nextState.sectionA.primaryPhone, '555-0100')
  assert.equal(nextState.sectionC.paysForCare, 'no')
  assert.deepEqual(nextState.sectionC.careExpenses, [])
  assert.equal(nextState.sectionD.hasMedicare, 'yes')
  assert.equal(nextState.sectionD.jobOffersHealthInsurance, 'no')
  assert.equal(nextState.documentUploads.dependent_care, 'my-receipt.pdf')
})

test('a partial connection fills only shared records and keeps the form unsigned', () => {
  const { nextState, nextMeta } = applySlateDataToMedicaid(
    createInitialMedicaidState(), {}, { identity: records.identity },
  )
  assert.deepEqual(Object.keys(nextMeta), ['identity'])
  assert.equal(nextState.sectionA.firstName, 'Maria')
  assert.equal(nextState.sectionA.primaryPhone, '')
  assert.equal(nextState.sectionD.hasMedicare, '')
  assert.equal(nextState.householdMembers.length, 1)
  assertUnsigned(nextState)
})

for (const scenario of DEMO_SCENARIOS) {
  test(`${scenario.id} completes its active steps and leaves signing blank`, () => {
    const state = syncDerivedCollections(buildDemoScenario(scenario.id))
    for (const step of getActiveSteps(state).filter((step) => step.id !== 'sign_and_submit')) {
      assert.deepEqual(validateStep(step.id, state, {}), [], step.id)
    }
    assertUnsigned(state)
  })
}
