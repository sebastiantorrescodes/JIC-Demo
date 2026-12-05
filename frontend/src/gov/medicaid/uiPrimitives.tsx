import type { ReactNode } from 'react'
import { Icon, SlateMark } from '../../components/ui.tsx'
import type { StepDefinition, StepValidationError, YesNo } from './types.ts'

export function StepProgressHeader({
  currentIndex,
  steps,
  routeBadge,
  headingRef,
  applicationLabel = 'Medicaid application',
}: {
  currentIndex: number
  steps: readonly Pick<StepDefinition, 'title' | 'sourceRef'>[]
  applicationLabel?: string
  routeBadge?: string
  headingRef: React.RefObject<HTMLHeadingElement | null>
}) {
  const step = steps[currentIndex]
  const total = steps.length
  const stepNum = currentIndex + 1
  const pct = Math.round((stepNum / total) * 100)

  return (
    <div className="mt-6 rounded-lg border border-slate-200 bg-gov-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-gov-800">
          Step {stepNum} of {total}
          <span className="ml-2 font-normal text-slate-600">({pct}%)</span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {routeBadge && (
            <span className="inline-flex items-center rounded-full bg-gov-100 px-2.5 py-0.5 text-xs font-semibold text-gov-800">
              {routeBadge}
            </span>
          )}
          <span className="text-xs text-slate-600">{step.sourceRef}</span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`${applicationLabel} progress: Step ${stepNum} of ${total}`}
        aria-valuenow={stepNum}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuetext={`Step ${stepNum} of ${total}: ${step.title}`}
        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-gov-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-3 text-2xl font-bold text-gov-800 outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
      >
        {step.title}
      </h2>
    </div>
  )
}

export function ErrorSummary({
  errors,
  summaryRef,
}: {
  errors: StepValidationError[]
  summaryRef: React.RefObject<HTMLDivElement | null>
}) {
  if (errors.length === 0) return null
  return (
    <div
      ref={summaryRef}
      tabIndex={-1}
      role="alert"
      aria-labelledby="medicaid-error-summary-title"
      className="mt-6 border-l-4 border-red-600 bg-red-50 p-4 text-red-900 outline-none"
    >
      <p id="medicaid-error-summary-title" className="font-bold">
        Please fix the following before continuing ({errors.length}):
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
        {errors.map((err, idx) => (
          <li key={`${err.fieldId}-${idx}`}>
            <a
              href={`#${err.fieldId}`}
              onClick={(e) => {
                e.preventDefault()
                const el = document.getElementById(err.fieldId)
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  if (el instanceof HTMLElement) el.focus()
                }
              }}
              className="underline hover:text-red-700"
            >
              {err.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SendProofTag({ detail }: { detail?: string }) {
  return (
    <span
      className="ml-2 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-900 ring-1 ring-inset ring-amber-300"
      title={detail ?? 'Refer to Supporting documents for acceptable proof'}
    >
      SEND PROOF
    </span>
  )
}

export function VerifiedBadge({ by }: { by: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-brand-700">
      <SlateMark className="h-4 w-4" /> Verified by Slate · {by}
    </span>
  )
}

export function SectionCallout({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warning' | 'slate' | 'stop'
  title?: string
  children: ReactNode
}) {
  const styles = {
    info: 'border-gov-600 bg-gov-50 text-slate-800',
    warning: 'border-amber-600 bg-amber-50 text-amber-950',
    slate: 'border-brand-600 bg-brand-50 text-brand-900',
    stop: 'border-red-700 bg-red-50/70 text-slate-900',
  }
  return (
    <div className={`rounded-r border-l-4 px-4 py-3 text-[15px] ${styles[tone]}`}>
      {title && <p className="font-bold">{title}</p>}
      <div className={title ? 'mt-1 space-y-1' : 'space-y-1'}>{children}</div>
    </div>
  )
}

export function FieldError({
  fieldId,
  errors,
}: {
  fieldId: string
  errors: StepValidationError[]
}) {
  const match = errors.find((e) => e.fieldId === fieldId)
  if (!match) return null
  return (
    <p id={`${fieldId}-err`} className="mt-1 text-sm font-medium text-red-700">
      {match.message}
    </p>
  )
}

export function TextField({
  id,
  label,
  value,
  onChange,
  errors = [],
  type = 'text',
  placeholder,
  help,
  locked = false,
  required = false,
  proofTag = false,
  className = '',
  maxLength,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  errors?: StepValidationError[]
  type?: 'text' | 'date' | 'tel' | 'number'
  placeholder?: string
  help?: string
  locked?: boolean
  required?: boolean
  proofTag?: boolean
  className?: string
  maxLength?: number
}) {
  const hasErr = errors.some((e) => e.fieldId === id)
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[15px] font-semibold text-slate-900">
        {label}
        {required && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}
        {proofTag && <SendProofTag />}
      </label>
      {help && <p className="mt-0.5 text-sm text-slate-600">{help}</p>}
      <div className="relative mt-1">
        <input
          id={id}
          type={type}
          value={value}
          readOnly={locked}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={hasErr || undefined}
          aria-describedby={hasErr ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded border px-3 py-2.5 text-[16px] outline-none focus:ring-4 ${
            locked
              ? 'border-brand-300 bg-brand-50/70 pr-9 text-brand-900 focus:ring-brand-100'
              : hasErr
                ? 'border-red-600 bg-white focus:ring-red-100'
                : 'border-slate-500 bg-white focus:border-gov-600 focus:ring-gov-100'
          }`}
        />
        {locked && <Icon name="check" className="absolute right-3 top-3 h-4 w-4 text-brand-600" />}
      </div>
      <FieldError fieldId={id} errors={errors} />
    </div>
  )
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  errors = [],
  help,
  required = false,
  className = '',
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  errors?: StepValidationError[]
  help?: string
  required?: boolean
  className?: string
}) {
  const hasErr = errors.some((e) => e.fieldId === id)
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[15px] font-semibold text-slate-900">
        {label}
        {required && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}
      </label>
      {help && <p className="mt-0.5 text-sm text-slate-600">{help}</p>}
      <select
        id={id}
        value={value}
        aria-invalid={hasErr || undefined}
        aria-describedby={hasErr ? `${id}-err` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-1 w-full rounded border px-3 py-2.5 text-[16px] outline-none focus:ring-4 ${
          hasErr
            ? 'border-red-600 bg-white focus:ring-red-100'
            : 'border-slate-500 bg-white focus:border-gov-600 focus:ring-gov-100'
        }`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <FieldError fieldId={id} errors={errors} />
    </div>
  )
}

export function YesNoField({
  id,
  legend,
  value,
  onChange,
  errors = [],
  help,
  proofTag = false,
  required = false,
}: {
  id: string
  legend: string
  value: YesNo
  onChange: (v: YesNo) => void
  errors?: StepValidationError[]
  help?: string
  proofTag?: boolean
  required?: boolean
}) {
  const hasErr = errors.some((e) => e.fieldId === id)
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      className={`rounded-md border p-4 outline-none ${hasErr ? 'border-red-600 bg-red-50/30' : 'border-slate-200 bg-white'}`}
    >
      <legend className="px-1 text-[16px] font-semibold text-slate-900">
        {legend}
        {required && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}
        {proofTag && <SendProofTag />}
      </legend>
      {help && <p className="mt-1 text-sm text-slate-600">{help}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        {(
          [
            { val: 'yes', label: 'Yes' },
            { val: 'no', label: 'No' },
          ] as const
        ).map((opt) => {
          const checked = value === opt.val
          return (
            <label
              key={opt.val}
              className={`inline-flex min-w-[96px] cursor-pointer items-center gap-2 rounded border px-4 py-2 text-[15px] font-semibold transition ${
                checked
                  ? 'border-gov-600 bg-gov-50 text-gov-800 ring-2 ring-gov-600/20'
                  : 'border-slate-400 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name={id}
                value={opt.val}
                checked={checked}
                onChange={() => onChange(opt.val)}
                className="h-4 w-4 accent-gov-600"
              />
              {opt.label}
            </label>
          )
        })}
      </div>
      <FieldError fieldId={id} errors={errors} />
    </fieldset>
  )
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
  help,
}: {
  id?: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  help?: string
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-[15px] text-slate-900">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 flex-none accent-gov-600"
      />
      <span>
        <span className="font-medium">{label}</span>
        {help && <span className="mt-0.5 block text-sm text-slate-600">{help}</span>}
      </span>
    </label>
  )
}

export function StepNavFooter({
  canGoPrevious,
  isLastStep,
  submitting,
  returnToReviewAvailable,
  onPrevious,
  onNext,
  onReturnToReview,
  submitLabel = 'Submit application',
}: {
  canGoPrevious: boolean
  isLastStep: boolean
  submitting: boolean
  returnToReviewAvailable: boolean
  onPrevious: () => void
  onNext: () => void
  onReturnToReview: () => void
  submitLabel?: string
}) {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 pt-6">
      <div className="flex flex-wrap items-center gap-3">
        {canGoPrevious && (
          <button
            type="button"
            onClick={onPrevious}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded border-2 border-gov-600 bg-white px-5 py-2.5 font-semibold text-gov-600 transition hover:bg-gov-50 focus:outline-none focus:ring-4 focus:ring-gov-100 disabled:opacity-60"
          >
            <Icon name="back" className="h-4 w-4" />
            Previous
          </button>
        )}
        {returnToReviewAvailable && !isLastStep && (
          <button
            type="button"
            onClick={onReturnToReview}
            disabled={submitting}
            className="rounded border border-slate-400 bg-white px-4 py-2.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-gov-100"
          >
            Save &amp; return to review
          </button>
        )}
      </div>

      <button
        type={isLastStep ? 'submit' : 'button'}
        onClick={isLastStep ? undefined : (event) => {
          event.preventDefault()
          onNext()
        }}
        disabled={submitting}
        className="ml-auto inline-flex items-center gap-2 rounded bg-gov-600 px-6 py-3 font-semibold text-white transition hover:bg-gov-700 focus:outline-none focus:ring-4 focus:ring-gov-100 disabled:opacity-60"
      >
        {isLastStep ? (
          submitting ? 'Submitting…' : submitLabel
        ) : (
          <>
            Next
            <Icon name="arrow" className="h-4 w-4" />
          </>
        )}
      </button>
    </div>
  )
}
