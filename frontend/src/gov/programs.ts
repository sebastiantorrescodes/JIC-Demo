import type { AgencyData, ScopeId } from '../api.ts'

export interface Program {
  id: string
  agency: string
  name: string
  short: string
  blurb: string
  processing: string
  scopes: ScopeId[]
}

// The agency's own configuration (mirrors the agencies seeded in the backend).
export const PROGRAMS: Program[] = [
  {
    id: 'snap',
    agency: 'Columbia Dept. of Human Services',
    name: 'SNAP Food Assistance',
    short: 'SNAP',
    blurb: 'Monthly benefits on an EBT card to help your household buy groceries.',
    processing: 'Up to 30 days',
    scopes: ['identity', 'residency', 'household', 'employment', 'income'],
  },
  {
    id: 'medicaid',
    agency: 'Columbia Health Care Authority',
    name: 'Medicaid',
    short: 'Medicaid',
    blurb: 'Free or low-cost health coverage for eligible adults and children.',
    processing: 'Up to 45 days',
    scopes: ['identity', 'residency', 'household', 'income', 'tax'],
  },
  {
    id: 'housing',
    agency: 'Columbia Housing Finance Agency',
    name: 'Housing Assistance',
    short: 'Housing',
    blurb: 'Rental assistance that caps your rent share based on income.',
    processing: '60–90 days',
    scopes: ['identity', 'residency', 'household', 'income', 'tax'],
  },
]

export const DOC_LABELS: Record<ScopeId, string> = {
  identity: 'Proof of identity',
  residency: 'Proof of residency',
  household: 'Household composition',
  employment: 'Employment verification',
  income: 'Proof of income',
  tax: 'Most recent tax return',
}

export const DOC_EXAMPLES: Record<ScopeId, string> = {
  identity: "Driver's license, state ID, or passport",
  residency: 'Lease, utility bill, or bank statement',
  household: 'Birth certificates for each household member',
  employment: 'Letter from employer',
  income: 'Last 30 days of pay stubs',
  tax: 'Federal tax return (Form 1040)',
}

export interface Field {
  key: string
  label: string
  scope: ScopeId
  from: (d: AgencyData) => string
  width?: 'full' | 'half' | 'third'
}

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

export const FIELDS: Field[] = [
  { key: 'full_name', label: 'Full legal name', scope: 'identity', from: (d) => str(d.identity?.full_name), width: 'full' },
  { key: 'date_of_birth', label: 'Date of birth', scope: 'identity', from: (d) => str(d.identity?.date_of_birth), width: 'half' },
  { key: 'ssn_last4', label: 'SSN (last 4)', scope: 'identity', from: (d) => str(d.identity?.ssn_last4), width: 'half' },
  { key: 'street', label: 'Street address', scope: 'residency', from: (d) => str(d.residency?.street), width: 'full' },
  { key: 'city', label: 'City', scope: 'residency', from: (d) => str(d.residency?.city), width: 'third' },
  { key: 'state', label: 'State', scope: 'residency', from: (d) => str(d.residency?.state), width: 'third' },
  { key: 'zip', label: 'ZIP', scope: 'residency', from: (d) => str(d.residency?.zip), width: 'third' },
  { key: 'household_size', label: 'People in household', scope: 'household', from: (d) => str(d.household?.size), width: 'half' },
  { key: 'employer', label: 'Employer', scope: 'employment', from: (d) => str(d.employment?.employer), width: 'half' },
  { key: 'employment_status', label: 'Employment status', scope: 'employment', from: (d) => str(d.employment?.status), width: 'half' },
  {
    key: 'monthly_income',
    label: 'Gross monthly income ($)',
    scope: 'income',
    from: (d) => (typeof d.income?.monthly_gross === 'number' ? d.income.monthly_gross.toFixed(2) : ''),
    width: 'half',
  },
  { key: 'tax_agi', label: 'Adjusted gross income, last tax year ($)', scope: 'tax', from: (d) => str(d.tax?.adjusted_gross_income), width: 'half' },
  { key: 'filing_status', label: 'Filing status', scope: 'tax', from: (d) => str(d.tax?.filing_status), width: 'half' },
]
