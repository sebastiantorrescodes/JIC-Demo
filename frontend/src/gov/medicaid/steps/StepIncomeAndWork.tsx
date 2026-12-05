import { nextRowId } from '../types.ts'
import type {
  DependentCareEntry,
  IncomeEntry,
  MedicaidFormState,
  PayFrequency,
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

const PAY_FREQUENCIES: { value: PayFrequency; label: string }[] = [
  { value: '', label: 'Select frequency…' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'every_two_weeks', label: 'Every two weeks' },
  { value: 'twice_a_month', label: 'Twice a month' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'other', label: 'Other' },
]

function IncomeTableSection({
  sectionId,
  title,
  description,
  noneLabel,
  sourceColumnLabel,
  noneChecked,
  onToggleNone,
  entries,
  onAdd,
  onUpdate,
  onRemove,
  extraHeaderControl,
  errors,
  idPrefix,
  slateVerifiedBy,
}: {
  sectionId: string
  title: string
  description: string
  noneLabel: string
  sourceColumnLabel: string
  noneChecked: boolean
  onToggleNone: (checked: boolean) => void
  entries: IncomeEntry[]
  onAdd: () => void
  onUpdate: (id: string, patch: Partial<IncomeEntry>) => void
  onRemove: (id: string) => void
  extraHeaderControl?: React.ReactNode
  errors: StepValidationError[]
  idPrefix: string
  slateVerifiedBy?: string
}) {
  return (
    <fieldset
      id={sectionId}
      tabIndex={-1}
      className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 outline-none sm:p-5"
    >
      <legend className="px-1 text-lg font-bold text-gov-800">{title}</legend>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-[15px] text-slate-700">{description}</p>
        {slateVerifiedBy && <VerifiedBadge by={slateVerifiedBy} />}
      </div>

      <div className="flex flex-wrap items-center gap-6 rounded bg-slate-50 px-3 py-2.5">
        {extraHeaderControl}
        <CheckboxField
          label={noneLabel}
          checked={noneChecked}
          onChange={onToggleNone}
        />
      </div>

      <FieldError fieldId={sectionId} errors={errors} />

      {!noneChecked && (
        <div className="space-y-3">
          {entries.map((row, idx) => (
            <div
              key={row.id}
              className={`rounded-md border p-4 ${
                row.fromSlate ? 'border-brand-300 bg-brand-50/40' : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-gov-800">
                  Entry {idx + 1}
                  {row.fromSlate && (
                    <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800">
                      Verified by Slate
                    </span>
                  )}
                </span>
                {!row.fromSlate && (
                  <button
                    type="button"
                    onClick={() => onRemove(row.id)}
                    className="text-sm font-semibold text-red-700 underline hover:text-red-900"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
                <TextField
                  id={`${idPrefix}-${row.id}-person`}
                  label="Name of Person"
                  value={row.personName}
                  onChange={(v) => onUpdate(row.id, { personName: v })}
                  errors={errors}
                  locked={Boolean(row.fromSlate)}
                  required
                  className="sm:col-span-2"
                />
                <TextField
                  id={`${idPrefix}-${row.id}-source`}
                  label={sourceColumnLabel}
                  value={row.typeOrSource}
                  onChange={(v) => onUpdate(row.id, { typeOrSource: v })}
                  errors={errors}
                  locked={Boolean(row.fromSlate)}
                  required
                  className="sm:col-span-2"
                />
                <TextField
                  id={`${idPrefix}-${row.id}-amount`}
                  label="How Much? (before taxes) $"
                  value={row.amountBeforeTaxes}
                  onChange={(v) => onUpdate(row.id, { amountBeforeTaxes: v })}
                  errors={errors}
                  locked={Boolean(row.fromSlate)}
                  placeholder="0.00"
                  required
                  className="sm:col-span-1"
                />
                <SelectField
                  id={`${idPrefix}-${row.id}-freq`}
                  label="How Often? (weekly, monthly)"
                  value={row.frequency}
                  onChange={(v) => onUpdate(row.id, { frequency: v as PayFrequency })}
                  options={PAY_FREQUENCIES}
                  errors={errors}
                  required
                  className="sm:col-span-1"
                />
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={onAdd}
            className="rounded border-2 border-gov-600 bg-white px-4 py-2 text-sm font-semibold text-gov-600 hover:bg-gov-50"
          >
            + Add {title.toLowerCase()} entry
          </button>
        </div>
      )}
    </fieldset>
  )
}

export function StepIncome({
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
  const c = state.sectionC
  const primaryName = state.householdMembers[0]?.fullLegalName ?? ''

  const patchC = (patch: Partial<typeof c>) =>
    setState((prev) => ({ ...prev, sectionC: { ...prev.sectionC, ...patch } }))

  const makeEntry = (): IncomeEntry => ({
    id: nextRowId('inc'),
    personName: primaryName,
    typeOrSource: '',
    amountBeforeTaxes: '',
    frequency: 'monthly',
  })

  const totalEntries =
    c.earnings.length + c.unearned.length + c.contributions.length + c.otherIncome.length

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION C — Family Income">
        <p>
          Write the types of money and the amount received by everyone listed in Section B and <SendProofTag detail="Last 4 weeks of gross income proof" />.
        </p>
        <p className="text-sm text-slate-600">
          Please tell us how much you make before taxes are taken out.
        </p>
      </SectionCallout>

      <IncomeTableSection
        sectionId="secC-earnings"
        title="Earnings from Work"
        description="Includes wages, salaries, commissions, tips, overtime, self-employment."
        noneLabel="If no earnings from work, check here"
        sourceColumnLabel="Type of Income / Employer Name"
        noneChecked={c.noEarningsFromWork}
        onToggleNone={(checked) =>
          patchC({ noEarningsFromWork: checked, earnings: checked ? [] : c.earnings })
        }
        entries={c.earnings}
        onAdd={() => patchC({ noEarningsFromWork: false, earnings: [...c.earnings, makeEntry()] })}
        onUpdate={(id, patch) =>
          patchC({ earnings: c.earnings.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
        }
        onRemove={(id) => patchC({ earnings: c.earnings.filter((r) => r.id !== id) })}
        extraHeaderControl={
          <CheckboxField
            label="If you are self-employed, check here"
            checked={c.isSelfEmployed}
            onChange={(checked) => patchC({ isSelfEmployed: checked })}
          />
        }
        errors={errors}
        idPrefix="earn"
        slateVerifiedBy={slateMeta.income?.by}
      />

      <IncomeTableSection
        sectionId="secC-unearned"
        title="Unearned Income"
        description="Includes Social Security Benefits, disability payments, unemployment payments, interest and dividends, veterans’ benefits, Workers’ Compensation, child support payments/alimony, rental income, pension, annuities and trust income."
        noneLabel="If no unearned income, check here"
        sourceColumnLabel="Type of Income / Source"
        noneChecked={c.noUnearnedIncome}
        onToggleNone={(checked) =>
          patchC({ noUnearnedIncome: checked, unearned: checked ? [] : c.unearned })
        }
        entries={c.unearned}
        onAdd={() => patchC({ noUnearnedIncome: false, unearned: [...c.unearned, makeEntry()] })}
        onUpdate={(id, patch) =>
          patchC({ unearned: c.unearned.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
        }
        onRemove={(id) => patchC({ unearned: c.unearned.filter((r) => r.id !== id) })}
        errors={errors}
        idPrefix="unearned"
      />

      <IncomeTableSection
        sectionId="secC-contributions"
        title="Contributions"
        description="Money from relations or friends, roomers or boarders (include money that anyone gives you each month to help meet living expenses)."
        noneLabel="If no contributions, check here"
        sourceColumnLabel="Type of Income / Source"
        noneChecked={c.noContributions}
        onToggleNone={(checked) =>
          patchC({ noContributions: checked, contributions: checked ? [] : c.contributions })
        }
        entries={c.contributions}
        onAdd={() =>
          patchC({ noContributions: false, contributions: [...c.contributions, makeEntry()] })
        }
        onUpdate={(id, patch) =>
          patchC({
            contributions: c.contributions.map((r) => (r.id === id ? { ...r, ...patch } : r)),
          })
        }
        onRemove={(id) => patchC({ contributions: c.contributions.filter((r) => r.id !== id) })}
        errors={errors}
        idPrefix="contrib"
      />

      <IncomeTableSection
        sectionId="secC-other"
        title="Other"
        description="Temporary (cash) Assistance, Supplemental Security Income (SSI) payments, student grants, or loans."
        noneLabel="If none, check here"
        sourceColumnLabel="Type of Income / Source"
        noneChecked={c.noOtherIncome}
        onToggleNone={(checked) =>
          patchC({ noOtherIncome: checked, otherIncome: checked ? [] : c.otherIncome })
        }
        entries={c.otherIncome}
        onAdd={() => patchC({ noOtherIncome: false, otherIncome: [...c.otherIncome, makeEntry()] })}
        onUpdate={(id, patch) =>
          patchC({ otherIncome: c.otherIncome.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
        }
        onRemove={(id) => patchC({ otherIncome: c.otherIncome.filter((r) => r.id !== id) })}
        errors={errors}
        idPrefix="otherinc"
      />

      <div className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 sm:p-5">
        <TextField
          id="secC-adultsNoIncome"
          label="If you or any applying adult in Section B does not have income, tell us who?"
          value={c.adultsWithoutIncome}
          onChange={(v) => patchC({ adultsWithoutIncome: v })}
          placeholder="Optional if all applying adults have income listed above"
        />

        <div>
          <label htmlFor="secC-noIncomeExplain" className="block text-[15px] font-semibold text-slate-900">
            1. If there is no income listed above, please explain how you are living: (For example: living with friend or relative)
            {totalEntries === 0 && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}
          </label>
          <textarea
            id="secC-noIncomeExplain"
            rows={3}
            value={c.noIncomeLivingExplanation}
            onChange={(e) => patchC({ noIncomeLivingExplanation: e.target.value })}
            className="mt-1 w-full rounded border border-slate-500 px-3 py-2 text-[16px] outline-none focus:border-gov-600 focus:ring-4 focus:ring-gov-100"
            placeholder="Explain how living expenses such as food and housing are being paid if no income is listed above"
          />
          <FieldError fieldId="secC-noIncomeExplain" errors={errors} />
        </div>
      </div>
    </div>
  )
}

export function StepWorkSchoolSupport({
  state,
  setState,
  errors,
}: {
  state: MedicaidFormState
  setState: React.Dispatch<React.SetStateAction<MedicaidFormState>>
  errors: StepValidationError[]
}) {
  const c = state.sectionC
  const patchC = (patch: Partial<typeof c>) =>
    setState((prev) => ({ ...prev, sectionC: { ...prev.sectionC, ...patch } }))

  const addCare = () => {
    const next: DependentCareEntry = {
      id: nextRowId('care'),
      personName: '',
      amount: '',
      frequency: 'monthly',
    }
    patchC({ careExpenses: [...c.careExpenses, next] })
  }

  return (
    <div className="space-y-6">
      <SectionCallout tone="info" title="SECTION C (Continued) — Work, School, and Support Costs">
        <p>
          Tell us about recent job changes, student status, dependent care expenses while working or attending school, Family Planning Services interest, and court-ordered support.
        </p>
      </SectionCallout>

      {/* Q2 */}
      <div className="space-y-3">
        <YesNoField
          id="secC-q2"
          legend="2. Have you or anyone who is applying changed jobs or stopped working in the last 3 months?"
          value={c.changedOrStoppedJobLast3Months}
          onChange={(v) => patchC({ changedOrStoppedJobLast3Months: v })}
          errors={errors}
          required
        />
        {c.changedOrStoppedJobLast3Months === 'yes' && (
          <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <TextField
              id="secC-q2-date"
              label="If yes: Your last job was — Date"
              type="date"
              value={c.lastJobDate}
              onChange={(v) => patchC({ lastJobDate: v })}
              errors={errors}
              required
            />
            <TextField
              id="secC-q2-employer"
              label="Name of Employer"
              value={c.lastJobEmployer}
              onChange={(v) => patchC({ lastJobEmployer: v })}
              errors={errors}
              required
            />
          </div>
        )}
      </div>

      {/* Q3 */}
      <div className="space-y-3">
        <YesNoField
          id="secC-q3"
          legend="3. Are you or anyone who is applying a student in a vocational, undergraduate, or graduate program?"
          value={c.isStudent}
          onChange={(v) => patchC({ isStudent: v })}
          errors={errors}
          required
        />
        {c.isStudent === 'yes' && (
          <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <SelectField
              id="secC-q3-attendance"
              label="Attendance"
              value={c.studentAttendance}
              onChange={(v) => patchC({ studentAttendance: v as typeof c.studentAttendance })}
              options={[
                { value: '', label: 'Select…' },
                { value: 'full_time', label: 'Full Time' },
                { value: 'part_time', label: 'Part Time' },
              ]}
            />
            <SelectField
              id="secC-q3-level"
              label="Program Level"
              value={c.studentLevel}
              onChange={(v) => patchC({ studentLevel: v as typeof c.studentLevel })}
              options={[
                { value: '', label: 'Select…' },
                { value: 'undergraduate', label: 'Undergraduate' },
                { value: 'graduate', label: 'Graduate' },
              ]}
            />
            <TextField
              id="secC-q3-name"
              label="Name of Student"
              value={c.studentName}
              onChange={(v) => patchC({ studentName: v })}
              errors={errors}
              required
            />
          </div>
        )}
      </div>

      {/* Q4 */}
      <div className="space-y-3">
        <YesNoField
          id="secC-q4"
          legend="4. Do you have to pay for childcare (or for the care of a disabled adult) in order to work or go to school?"
          value={c.paysForCare}
          onChange={(v) => {
            patchC({
              paysForCare: v,
              careExpenses: v === 'yes' && c.careExpenses.length === 0
                ? [{ id: nextRowId('care'), personName: '', amount: '', frequency: 'monthly' }]
                : c.careExpenses,
            })
          }}
          proofTag={c.paysForCare === 'yes'}
          errors={errors}
          required
        />
        {c.paysForCare === 'yes' && (
          <div id="secC-q4-rows" tabIndex={-1} className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4 outline-none">
            <FieldError fieldId="secC-q4-rows" errors={errors} />
            {c.careExpenses.map((row, idx) => (
              <div key={row.id} className="grid grid-cols-1 gap-3 rounded border border-slate-200 bg-white p-3 sm:grid-cols-6">
                <TextField
                  id={`care-${row.id}-name`}
                  label="Child’s / Adult’s Name"
                  value={row.personName}
                  onChange={(v) =>
                    patchC({
                      careExpenses: c.careExpenses.map((r) =>
                        r.id === row.id ? { ...r, personName: v } : r,
                      ),
                    })
                  }
                  errors={errors}
                  required
                  className="sm:col-span-2"
                />
                <TextField
                  id={`care-${row.id}-amount`}
                  label="How Much? $"
                  value={row.amount}
                  onChange={(v) =>
                    patchC({
                      careExpenses: c.careExpenses.map((r) =>
                        r.id === row.id ? { ...r, amount: v } : r,
                      ),
                    })
                  }
                  errors={errors}
                  required
                  className="sm:col-span-2"
                />
                <SelectField
                  id={`care-${row.id}-freq`}
                  label="How Often? (weekly, every two weeks, monthly)"
                  value={row.frequency}
                  onChange={(v) =>
                    patchC({
                      careExpenses: c.careExpenses.map((r) =>
                        r.id === row.id ? { ...r, frequency: v as PayFrequency } : r,
                      ),
                    })
                  }
                  options={PAY_FREQUENCIES}
                  className="sm:col-span-2"
                />
                {idx > 0 && (
                  <div className="sm:col-span-6">
                    <button
                      type="button"
                      onClick={() =>
                        patchC({ careExpenses: c.careExpenses.filter((r) => r.id !== row.id) })
                      }
                      className="text-sm font-semibold text-red-700 underline"
                    >
                      Remove entry
                    </button>
                  </div>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addCare}
              className="rounded border-2 border-gov-600 bg-white px-3 py-1.5 text-sm font-semibold text-gov-600 hover:bg-gov-50"
            >
              + Add another care expense
            </button>
          </div>
        )}
      </div>

      {/* Q5 */}
      <YesNoField
        id="secC-q5"
        legend="5. If you are not eligible for Medicaid coverage, you may still be eligible for the Family Planning Benefit Program. Are you interested in receiving coverage for Family Planning Services only?"
        value={c.interestedInFamilyPlanningOnly}
        onChange={(v) => patchC({ interestedInFamilyPlanningOnly: v })}
        errors={errors}
        required
      />

      {/* Q6 */}
      <div className="space-y-3">
        <YesNoField
          id="secC-q6"
          legend="6. Are you or your spouse / other parent required to pay court ordered support?"
          value={c.paysCourtOrderedSupport}
          onChange={(v) => patchC({ paysCourtOrderedSupport: v })}
          proofTag={c.paysCourtOrderedSupport === 'yes'}
          errors={errors}
          required
        />
        {c.paysCourtOrderedSupport === 'yes' && (
          <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <TextField
              id="secC-q6-who"
              label="Who"
              value={c.courtOrderedSupportWho}
              onChange={(v) => patchC({ courtOrderedSupportWho: v })}
              errors={errors}
              required
            />
            <TextField
              id="secC-q6-amount"
              label="How Much? $"
              value={c.courtOrderedSupportAmount}
              onChange={(v) => patchC({ courtOrderedSupportAmount: v })}
              errors={errors}
              required
            />
          </div>
        )}
      </div>
    </div>
  )
}
