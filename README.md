# Slate: Plaid for Government

**Verify once. Apply everywhere.**

Slate is consent-based infrastructure for verifying and sharing data. It makes applying for government benefits faster, simpler, and harder to defraud. With the applicant's explicit permission, a government application pulls **verified records straight from trusted sources** instead of asking people to upload the same documents again and again.

> This is a proof-of-concept built for an innovation competition. **Every person, agency, and record in it is fictional.** It does not connect to the IRS, SSA, Medicaid, or any other real government system.

---

## The problem

- Citizens submit the same documents over and over for different programs.
- Agencies run on fragmented systems that rarely share data.
- Eligible people get delayed or denied because of missing paperwork.
- Caseworkers spend hours checking documents by hand.
- With generative AI, forged documents are getting harder to spot.
- People have little visibility into who holds their personal information.

## What Slate does

Slate sits between **authoritative data sources**, **individuals**, and **government agencies**:

1. An agency's application asks for the categories of data it needs (identity, income, residency, and so on).
2. The applicant reviews the request in **Slate Connect** and approves exactly what to share.
3. Slate retrieves and verifies those records from the sources that issued them.
4. The agency receives **only the authorized data**, already verified, and the form fills itself in.
5. The applicant can see every access in their **Slate dashboard** and revoke future access at any time.

Slate does **not** decide eligibility. That decision stays with the agency.

---

## Demo

The MVP has three interfaces and one backend:

| Interface | URL | What it shows |
| --- | --- | --- |
| **Demo launcher** | `/` | Links to each interface, backend status, and a demo reset button |
| **Government portal** | `/gov` | A simulated state benefits site (SNAP, Medicaid, Housing Assistance) that integrates "Connect with Slate" |
| **Slate Connect** | modal on `/gov/apply/:program` | The consent flow: sign in, choose categories, authorize, verify, return data |
| **Citizen dashboard** | `/dashboard` | Verified info, data sources, applications, active permissions, access history, revoke |

### Suggested walkthrough (about 3 minutes)

1. Open **`/gov`**, pick **SNAP**, and start an application.
2. Click **Connect with Slate**, sign in, and review the requested categories. Optionally turn one off.
3. **Authorize.** Watch Slate verify each record with its source.
4. Back on the portal, the verified fields are **filled in and locked**, and no uploads are needed. Click **Submit**.
5. Open the **Slate dashboard**. You'll see the application, the new permission, and an audit trail of every access.
6. Apply for **Medicaid**. Records verified the first time are **reused**, so this time takes seconds.
7. In the dashboard, **revoke** SNAP's access. On the SNAP confirmation page, click **Re-check verified data**: the agency is refused, and the refusal is logged.

**Demo account** (fictional citizen *Maria Alvarez*):

```
Email:    maria@example.com
Password: slate-demo
```

---

## Getting started

### Prerequisites

- Python 3.11+
- Node.js 20+
- *(Optional)* A [Supabase](https://supabase.com) project. Without one, the backend uses an in-memory store.

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1      # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
fastapi dev main.py
```

The API runs at **http://127.0.0.1:8000**, with interactive docs at **http://127.0.0.1:8000/docs**.

### 2. Frontend (React + Vite)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server forwards `/api/*` requests to the backend.

### 3. Supabase (optional)

Without Supabase configured, the backend runs on an **in-memory store** seeded with demo data, and the data resets whenever the server restarts. To make data persist:

1. Create a Supabase project.
2. In the **SQL Editor**, run [`backend/supabase/schema.sql`](backend/supabase/schema.sql).
3. Create `backend/.env` from [`backend/.env.example`](backend/.env.example):
   ```
   SUPABASE_URL=https://<project-id>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<secret or service_role key>
   SLATE_JWT_SECRET=<random string, 32+ characters>
   ```
   Both Supabase values are under **Project Settings → API Keys / Data API**. Only the backend uses the secret key; never put it in the frontend or commit it.
4. Seed the demo data with `python seed.py`. Re-run it any time to reset.

---

## Deploy to Railway

The root `Dockerfile` builds React and runs FastAPI as a single service. The site and `/api` share a domain.

1. From the repository root, run `railway login` and link a project with `railway link` or create one with `railway init --name slate-demo`. Add a service with `railway add --service slate-demo`.
2. Set a private session signing key with `openssl rand -hex 32 | railway variable set --service slate-demo --stdin SLATE_JWT_SECRET`.
3. In the Railway service settings, set one replica and a health check at `/api/health` with a 60-second timeout.
4. Run `railway up --service slate-demo` and `railway domain --service slate-demo`. Check the generated HTTPS URL and `/api/health` on that domain.

Railway uses the seeded in-memory demo out of the box. Data resets on restart or redeploy. The demo account and reset button are shared by all visitors. To retain application records across restarts, use a dedicated, seeded demo Supabase project and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the Railway service. Keep a single replica because benefit estimate answers are stored in process memory even with Supabase enabled.

To run the deployment image locally, use `docker build -t slate-demo .` and `docker run --rm -p 127.0.0.1:8080:8080 slate-demo`. Open `http://localhost:8080`.

---

## How it works

```
 Government portal ──► POST /agency/link-token ───────────► link_token
        │
        ▼ opens Slate Connect with link_token
 Slate Connect ──► sign in ──► choose categories ──► POST /connect/consent
        │                                             (verifies records)
        ▼ returns single-use public_token
 Government portal ──► POST /agency/exchange ─────────────► access_token
        │
        ▼
 GET /agency/data  (Bearer access_token) ──► only the consented categories
```

- **Plaid-style token flow.** A short-lived *link token* starts a session. A *single-use public token* is returned after consent. The agency exchanges it for an *access token* that is scoped to the approved categories.
- **Least privilege.** `GET /agency/data` returns only the categories the citizen approved.
- **Revocation.** Revoking a permission blocks future retrieval (HTTP 403). Data the agency already received is governed by the agency's own records policy.
- **Audit trail.** Every sign-in, verification, consent, data access, denial, and revocation is logged and shown to the citizen.
- **Normalization.** Each mock source returns data in its own format. Slate converts it into one schema per category.

### Mock data sources

| Source | Provides |
| --- | --- |
| Columbia Dept. of Motor Vehicles | Identity, residency |
| Columbia Vital Records Office | Household |
| Columbia Workforce Commission | Employment |
| PayGrid Payroll Network | Income |
| Federal Tax Records (simulated) | Tax records |

---

## Project structure

```
JIC-Demo/
├── backend/                 FastAPI service ("Slate API")
│   ├── main.py              App entry point, CORS, routers
│   ├── routers/
│   │   ├── agency.py        Agency-facing API (link token, exchange, data, applications)
│   │   ├── connect.py       Slate Connect consent flow
│   │   ├── me.py            Citizen dashboard API
│   │   └── demo.py          Demo reset/info helpers
│   ├── sources.py           Mock sources: normalization + verification
│   ├── auth.py              Simulated sign-in, session JWTs
│   ├── audit.py             Audit logging
│   ├── store.py             Storage layer (Supabase or in-memory)
│   ├── seed_data.py         Fictional demo data
│   ├── seed.py              Reset/seed Supabase
│   ├── supabase/schema.sql  Database schema
│   └── tests/               API flow tests (pytest)
└── frontend/                React + Vite + Tailwind
    └── src/
        ├── gov/             Simulated government portal
        ├── connect/         Slate Connect modal
        ├── dashboard/       Citizen dashboard
        ├── routes/          Demo launcher
        ├── components/      Shared UI
        └── api.ts           API client and types
```

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, React Router, Plus Jakarta Sans
- **Backend:** Python, FastAPI, PyJWT
- **Database:** Supabase (PostgreSQL), with an in-memory fallback for local demos

## Testing

```powershell
cd backend
python -m pytest -q
```

The tests cover login, scope filtering, required categories, single-use tokens, revocation, audit logging, and reuse of verified records across programs.

---

## Scope and limitations

This is a competition MVP, not a production system:

- **All data is simulated.** There are no real government or financial integrations.
- **Authentication is simulated.** There is one demo account and no real identity proofing.
- **Agency calls come from the browser.** In production, the token exchange and data retrieval would run server-to-server with agency credentials.
- **Application status is simulated.** A submitted application moves to "under review" after a short delay.

## Roadmap ideas

- Caseworker view showing which fields were verified and which were uploaded
- Developer portal and SDK for agencies integrating "Connect with Slate"
- Real identity proofing (e.g., IAL2) and integrations with authoritative sources
- Fine-grained, time-limited consents and data-minimization controls
