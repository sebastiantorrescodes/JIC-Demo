// Thin client for the Slate API (proxied to FastAPI by Vite).

export type ScopeId = 'identity' | 'residency' | 'household' | 'employment' | 'income' | 'tax'

export const SCOPE_LABELS: Record<ScopeId, string> = {
  identity: 'Identity',
  residency: 'Residency',
  household: 'Household',
  employment: 'Employment',
  income: 'Income',
  tax: 'Tax records',
}

export interface User {
  id: string
  email: string
  full_name: string
  phone: string
  created_at: string
}

export interface AgencyRef {
  id: string
  name: string
  program: string
  short: string
}

export interface ConnectScope {
  id: ScopeId
  label: string
  description: string
  icon: string
  reason: string
  required: boolean
  source: { id: string; name: string; kind: string } | null
}

export interface ConnectSession {
  agency: AgencyRef
  scopes: ConnectScope[]
}

export interface VerifiedItem {
  scope: ScopeId
  label: string
  source_name: string
  verified_at: string
  reused: boolean
}

export type AgencyData = Partial<Record<ScopeId, Record<string, unknown>>>

export interface ApplicationSummary {
  schema_version?: string
  form_id?: 'LDSS-4826' | 'LDSS-5166'
  filing_stage?: 'initial' | 'complete'
  msp_only?: boolean
  supplement_a_included?: boolean
  nursing_home_included?: boolean
  applicants_count?: number
}

export interface Application {
  id: string
  agency: AgencyRef
  confirmation_number: string
  status: 'submitted' | 'under_review' | 'approved' | 'denied'
  method: 'slate' | 'manual'
  verified_scopes: ScopeId[]
  verified_scope_labels: string[]
  uploaded_documents: string[]
  form?: Record<string, unknown>
  summary?: ApplicationSummary
  submitted_at: string
}

export interface Consent {
  id: string
  status: 'active' | 'revoked'
  scopes: ScopeId[]
  scope_labels: string[]
  created_at: string
  revoked_at: string | null
  last_accessed_at: string | null
  access_count: number
  agency: AgencyRef
}

export interface RecordSummary {
  scope: ScopeId
  label: string
  source_name: string
  status: 'verified' | 'unverified'
  verified_at: string | null
  data: Record<string, unknown> | null
}

export interface Source {
  id: string
  name: string
  kind: string
  description: string
  provides: ScopeId[]
  provides_labels: string[]
  connected: boolean
  last_verified_at: string | null
}

export interface AuditEntry {
  id: string
  event: string
  actor: string
  details: Record<string, unknown>
  created_at: string
  agency: { name: string; short: string } | null
}

export type EstimateQuestionKey = 'shared_meals' | 'monthly_rent' | 'utilities_separate'

export interface EstimateAnswers {
  shared_meals: 'yes' | 'no' | null
  monthly_rent: number | null
  utilities_separate: 'yes' | 'included' | null
}

export interface EstimateFactor {
  id: string
  icon: string
  label: string
  detail: string
  kind: 'verified' | 'connected' | 'self_reported' | 'question' | 'agency'
  badge_label: string
  question_key: EstimateQuestionKey | null
}

export interface ProgramEstimate {
  id: string
  name: string
  purpose: string
  agency_name: string
  status_label: string
  status_tone: 'green' | 'amber'
  ready_count: number
  total_count: number
  ready_label: string
  summary: string
  footer_note: string
  factors: EstimateFactor[]
}

export interface EstimatesResponse {
  answers: EstimateAnswers
  programs: ProgramEstimate[]
}

const SESSION_KEY = 'slate_session'

export const session = {
  get: () => localStorage.getItem(SESSION_KEY),
  set: (token: string) => localStorage.setItem(SESSION_KEY, token),
  clear: () => localStorage.removeItem(SESSION_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

interface Options {
  method?: string
  body?: unknown
  /** 'session' = citizen Slate session; any other string = agency access token. */
  auth?: 'session' | string
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  const token = opts.auth === 'session' ? session.get() : opts.auth
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`/api${path}`, {
    method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const err = await res.json()
      if (typeof err.detail === 'string') message = err.detail
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 401 && opts.auth === 'session') session.clear()
    throw new ApiError(res.status, message)
  }
  return res.json() as Promise<T>
}

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export const fmtDateTime = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—'

export function timeAgo(iso: string | null | undefined) {
  if (!iso) return 'never'
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`
  return fmtDate(iso)
}

export const money = (n: unknown) =>
  typeof n === 'number' ? n.toLocaleString(undefined, { style: 'currency', currency: 'USD' }) : String(n ?? '')
