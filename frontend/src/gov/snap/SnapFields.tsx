import type { ReactNode } from 'react'
import { Icon } from '../../components/ui.tsx'
import type { StepValidationError } from '../medicaid/types.ts'
import { CheckboxField, FieldError, SelectField, TextField, VerifiedBadge } from '../medicaid/uiPrimitives.tsx'
import type { AgencyData } from '../../api.ts'
import type { Question, SnapRoute, StepId } from './questions.ts'
import { FORMS } from './questions.ts'
import type { SnapDraft, SnapView } from './model.ts'
import { documentName, getEvidence, getSectionGroups, getSteps, isInitial, suggestSimplified } from './model.ts'
import { FILING_GUIDANCE, SIMPLIFIED_PROOF, SIGNING_NOTICES } from './notices.ts'

export const secondaryButton = 'rounded border border-gov-600 px-3 py-2 text-sm font-semibold text-gov-700 hover:bg-gov-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gov-600'
const panel = 'min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5'
const link = 'font-semibold text-gov-700 underline underline-offset-2'

const verifiedBy = (data: AgencyData, scope: keyof AgencyData) =>
  String(data[scope]?._verified_by ?? 'the issuing source')

export function RouteSelection({ draft, view, onChange }: {
  draft: SnapDraft
  view: SnapView
  onChange: (route: SnapRoute) => void
}) {
  const suggested = suggestSimplified(view)
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold text-slate-900">Choose your SNAP form</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['standard', 'simplified'] as const).map((route) => (
          <label key={route} className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-lg border p-4 ${draft.route === route ? 'border-gov-600 bg-gov-50' : 'border-slate-300 bg-white'}`}>
            <input type="radio" name="snap-route" value={route} checked={draft.route === route}
              className="mt-1 h-4 w-4 shrink-0 accent-gov-600" onChange={() => onChange(route)} />
            <span>
              <span className="block font-bold text-gov-800">{FORMS[route].title}</span>
              <span className="mt-1 block text-sm text-slate-700">
                {route === 'standard' ? 'LDSS-4826 · Application or recertification' : 'LDSS-5166 · For people age 60 or older or people with disabilities'}
              </span>
              {route === 'simplified' && suggested && <span className="mt-1 block text-sm font-semibold text-gov-800">Suggested based on your answers</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="rounded-lg border border-slate-300 bg-white p-4">
      <summary className="cursor-pointer font-semibold text-gov-800">{title}</summary>
      <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-slate-700">{children}</div>
    </details>
  )
}

export function SourceNotes({ step, route }: { step: StepId; route: SnapRoute }) {
  const source = FORMS[route]
  const formLink = <a className={link} href={source.url} target="_blank" rel="noreferrer">Read the New York form ({source.id}, PDF)</a>
  if (step === 'about') return (
    <Notice title="Filing, recertification, and expedited processing">
      {FILING_GUIDANCE[route].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <p>{formLink}</p>
      {route === 'standard' && <p><a className={link} href="https://otda.ny.gov/programs/applications/4826A.pdf" target="_blank" rel="noreferrer">Instructions (LDSS-4826A, PDF)</a></p>}
    </Notice>
  )
  if (step === 'household') return <p className="text-slate-700">{route === 'standard' ? 'List everyone who lives with you even if they are not applying. List yourself first.' : 'List the people who live with you:'}</p>
  if (step === 'income') return <p className="text-slate-700">{route === 'standard'
    ? 'List ALL your income and the income of everyone living with you. This includes, but is not limited to wages, income from self-employment minus the cost of producing self-employment (for example: babysitting, cleaning, income from a roomer or boarder), child support, pensions, veteran’s benefits, disability, social security or SSI, grants or scholarships for rent or food, Temporary Assistance, and income from friends or relatives.'
    : 'Do you or anyone else in your house receive any of the following types of income?'}</p>
  if (step === 'resources') return <p className="text-slate-700">Resources do not affect the eligibility of most households applying for SNAP. However, some resource information is used to determine if you qualify for expedited processing of your application.</p>
  if (step === 'education') return (
    <div className="space-y-2 text-slate-700">
      <p>Enter the name of each applying person in the household aged 16 or older, including yourself. If you select “0 – Less than a high school diploma or equivalency”, enter their highest school grade completed (example – if a person is in 10th grade, put “9”). Additionally, please identify the primary language spoken for each individual in the SNAP household that is age 16 or older. The primary language is the language the individual speaks most often.</p>
      <p>NOTE: The provision of information regarding highest level of education, highest school grade and primary language spoken is voluntary. It will not affect the eligibility of the persons applying or the level of benefits received. The reason for this information is to meet federal reporting requirements.</p>
    </div>
  )
  if (step === 'representative') return (
    <p className="text-slate-700">
      You can authorize someone who knows your household circumstances to apply for SNAP for you. You can also authorize someone outside your household to get an authorized representative EBT card to buy food for you. If you would like to authorize someone, you must do so in writing. You may do so by printing the person’s name, address and phone number below. When an Authorized Representative is applying on behalf of a SNAP household that does not reside in an institution, both the Authorized Representative and a responsible adult member of the SNAP household must sign and date the signature sections, unless the Authorized Representative has been otherwise designated by the household in writing.
    </p>
  )
  if (step === 'documents') return (
    <Notice title="Interview and verification instructions">
      {route === 'simplified' ? SIMPLIFIED_PROOF.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
        : <p>SNAP interviews are usually done over the telephone. If you prefer an in-office interview, you must request one from your social services district.</p>}
      <p>{formLink}</p>
    </Notice>
  )
  if (step === 'sign') return (
    <Notice title="Rights, responsibilities, and SNAP penalty warning">
      {SIGNING_NOTICES[route].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <p>{formLink}</p>
    </Notice>
  )
  return null
}

export function SnapField({ question, value, verified, demo, errors, onChange, last4 }: {
  question: Question
  value: string
  verified?: string
  demo?: boolean
  errors: StepValidationError[]
  onChange: (value: string) => void
  last4?: string
}) {
  const { key: id, label, type, options = [], help, required } = question
  const invalid = errors.some((error) => error.fieldId === id)
  const hints = [help ? `${id}-help` : undefined, invalid ? `${id}-err` : undefined].filter(Boolean).join(' ') || undefined
  const valueLabel = type === 'check' ? (value === 'Yes' ? 'Yes' : '') : value.replaceAll('|', ', ')
  const fieldLabel = <>{label}{required && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}</>
  const helpText = help && <p id={`${id}-help`} className="mt-1 text-sm text-slate-600">{help}</p>

  const locked = Boolean(verified)
  let control: ReactNode
  if (locked && (type === 'choices' || type === 'yesno' || type === 'checks')) {
    control = (
      <div>
        <p className="text-[15px] font-semibold text-slate-900">{label}</p>
        {helpText}
        <div className="relative mt-1">
          <p id={id} tabIndex={-1} className="rounded border border-brand-300 bg-brand-50/70 px-3 py-2.5 pr-9 text-brand-900">{valueLabel}</p>
          <Icon name="check" className="absolute right-3 top-3 h-4 w-4 text-brand-600" />
        </div>
      </div>
    )
  } else if (type === 'check') {
    control = <div id={id} tabIndex={-1}><CheckboxField id={`${id}-check`} label={label} checked={value === 'Yes'} onChange={(checked) => onChange(checked ? 'Yes' : '')} /><FieldError fieldId={id} errors={errors} /></div>
  } else if (type === 'yesno' || type === 'checks') {
    const selected = value.split('|')
    control = (
      <fieldset id={id} tabIndex={-1} aria-describedby={hints} className={`min-w-0 rounded-md border p-3 focus-visible:outline-2 ${invalid ? 'border-red-600 bg-red-50/30' : 'border-slate-200'}`}>
        <legend className="max-w-full px-1 font-semibold">{fieldLabel}</legend>
        {helpText}
        <div className={type === 'yesno' ? 'mt-1 flex flex-wrap gap-2' : 'mt-2 grid gap-2'}>
          {(type === 'yesno' ? ['Yes', 'No'] : options).map((option) => (
            <label key={option} className="flex min-w-0 cursor-pointer items-start gap-2 rounded border border-slate-300 bg-white px-3 py-2 text-[15px] has-checked:border-gov-600 has-checked:bg-gov-50">
              <input type={type === 'yesno' ? 'radio' : 'checkbox'} name={id} value={option} checked={selected.includes(option)}
                aria-invalid={invalid || undefined}
                onChange={(event) => onChange(type === 'yesno' ? option : options.filter((item) =>
                  item === option ? event.target.checked : selected.includes(item)).join('|'))}
                className="mt-1 h-4 w-4 shrink-0 accent-gov-600" />
              <span>{option}</span>
            </label>
          ))}
        </div>
        <FieldError fieldId={id} errors={errors} />
      </fieldset>
    )
  } else if (type === 'choices') {
    control = <SelectField id={id} label={label} value={value} onChange={onChange} errors={errors} required={required} help={help}
      options={[{ value: '', label: 'Select an answer' }, ...options.map((option) => ({ value: option, label: option }))]} />
  } else if (type === 'memo' || type === 'ssn' || type === 'money' || type === 'whole') {
    const className = `w-full rounded border px-3 py-2.5 text-base focus:outline-none focus:ring-4 ${
      locked
        ? 'border-brand-300 bg-brand-50/70 pr-9 text-brand-900 focus:ring-brand-100'
        : invalid
          ? 'border-red-600 bg-white focus:ring-red-100'
          : 'border-slate-500 bg-white focus:border-gov-600 focus:ring-gov-100'
    }`
    control = (
      <div>
        <label htmlFor={id} className="block text-[15px] font-semibold text-slate-900">{fieldLabel}</label>
        {helpText}
        <div className="relative mt-1">
          {type === 'memo'
            ? <textarea id={id} rows={3} readOnly={locked} value={value} onChange={(event) => onChange(event.target.value)} className={className} aria-invalid={invalid || undefined} aria-describedby={hints} />
            : <input id={id} readOnly={locked} inputMode={type === 'money' ? 'decimal' : type === 'whole' ? 'numeric' : 'text'} autoComplete={type === 'ssn' ? 'off' : undefined}
                type={type === 'ssn' ? 'password' : 'text'} value={value} onChange={(event) => onChange(event.target.value)} className={className}
                aria-invalid={invalid || undefined} aria-describedby={[hints, last4 ? `${id}-suffix` : undefined].filter(Boolean).join(' ') || undefined} />}
          {locked && <Icon name="check" className="absolute right-3 top-3 h-4 w-4 text-brand-600" />}
        </div>
        {last4 && <p id={`${id}-suffix`} className="mt-1 text-sm text-brand-800">Slate verified the last four digits ending in {last4}.</p>}
        <FieldError fieldId={id} errors={errors} />
      </div>
    )
  } else {
    control = <TextField id={id} label={label} value={value} onChange={onChange} type={type} errors={errors} required={required} help={help} locked={locked} />
  }

  return <div className="min-w-0">{control}{verified && <div className="mt-1"><VerifiedBadge by={verified} /></div>}
    {demo && <p className="mt-1 text-xs text-slate-600">Fictional demo answer</p>}</div>
}

export function SnapDocuments({ draft, view, onFile }: {
  draft: SnapDraft
  view: SnapView
  onFile: (key: string, file: string) => void
}) {
  return (
    <div className="space-y-4">
      <SourceNotes step="documents" route={draft.route} />
      <p className="text-sm text-slate-700">Select demo files for any proof you have. This demo records the filename only. You can continue with outstanding proof.</p>
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-300 bg-white">
        {getEvidence(draft, view).map((item) => {
          const file = documentName(draft, view, item)
          return (
            <li key={item.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0"><h3 className="font-semibold">{item.label}</h3><p className="text-sm text-slate-600">{item.example}</p></div>
              <div className="min-w-0 text-sm sm:text-right">
                {item.verified ? <VerifiedBadge by={verifiedBy(view.data, item.verified)} /> : <>
                  <p className={file ? 'break-all font-semibold text-gov-800' : 'font-medium text-amber-800'}>
                    {file ? `Demo file selected · ${file}` : 'Proof still needed'}
                  </p>
                  <label className="inline-block cursor-pointer pt-1 font-semibold text-gov-700 underline focus-within:outline-2 focus-within:outline-offset-2">
                    {file ? 'Replace file' : 'Select demo file'}
                    <input type="file" aria-label={`Select demo file for ${item.label}`} className="sr-only"
                      onChange={(event) => { const name = event.target.files?.[0]?.name; if (name) onFile(item.key, name); event.target.value = '' }} />
                  </label>
                  {file && <button type="button" className="ml-4 font-semibold text-gov-700 underline" onClick={() => onFile(item.key, '')}>Remove file</button>}
                </>}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function SnapReview({ draft, view, onEdit }: { draft: SnapDraft; view: SnapView; onEdit: (step: StepId) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-slate-700">Review your answers before signing. Use Edit to correct a section.</p>
      {getSteps(draft).filter(({ id }) => id !== 'review' && id !== 'sign').map((step) => {
        const groups = getSectionGroups(step.id, draft, view)
        return (
          <section key={step.id} className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-gov-800">{step.title}</h3>
              <button type="button" className={secondaryButton} aria-label={`Edit ${step.title}`} onClick={() => onEdit(step.id)}>Edit</button>
            </div>
            {step.id === 'documents' ? <ul className="mt-3 space-y-2 text-sm">
              {getEvidence(draft, view).map((item) => (
                <li key={item.key} className="min-w-0 break-words">{item.label} · {item.verified ? 'Verified by Slate' : documentName(draft, view, item) || 'Proof still needed'}</li>
              ))}
            </ul> : groups.length ? groups.map((group, index) => {
              const answered = group.fields.filter((field) => view.answers[field.key])
              return <div key={group.rowId ?? index} className="mt-3 border-t border-slate-200 pt-3">
                {group.title && <h4 className="mb-2 font-semibold">{group.title}</h4>}
                {answered.length ? <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {answered.map((field) => {
                    const value = view.answers[field.key]
                    return <div key={field.key} className="min-w-0 [overflow-wrap:anywhere]">
                      <dt className="text-slate-600">{field.label}</dt>
                      <dd className="whitespace-pre-wrap font-semibold">{field.type === 'ssn' && value.toUpperCase() !== 'NONE' ? `•••-••-${value.slice(-4)}` : value.replaceAll('|', ', ')}</dd>
                    </div>
                  })}
                </dl> : <p className="text-sm text-slate-600">No answers entered.</p>}
              </div>
            }) : <p className="mt-3 text-sm text-slate-600">No answers entered.</p>}
          </section>
        )
      })}
      {isInitial(draft) && <p className="text-sm text-slate-700">This filing establishes a filing date. The remaining application and interview come later.</p>}
    </div>
  )
}

export function OptionalVoterRegistration() {
  return <Notice title="Optional voter registration">
    <p>“If you are not registered to vote where you live now, would you like to apply to register here today?”</p>
    <p>Applying to register or declining to register to vote will not affect the amount of assistance that you will be provided by this agency.</p>
    <a className={link} href="https://elections.ny.gov/voter-registration-process" target="_blank" rel="noreferrer">New York voter registration</a>
  </Notice>
}
