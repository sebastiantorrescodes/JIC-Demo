# Slate API (FastAPI)

## Setup (PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Run

```powershell
fastapi dev main.py        # http://127.0.0.1:8000, docs at /docs
```

Without a `.env`, the API uses an **in-memory store** seeded with fictional demo data
(it resets whenever the server restarts).

## Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. `copy .env.example .env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   (Project Settings → API). Keep the service-role key secret; only the backend uses it.
4. `python seed.py` loads the demo data (and wipes previous demo runs).

## Tests

```powershell
python -m pytest -q
```

## Demo account

`maria@example.com` / `slate-demo` (fictional citizen). `POST /api/demo/reset` or the
"Reset demo data" link on the landing page restores a clean state.

## API overview

| Area | Endpoints |
| --- | --- |
| Agency (integrator) | `POST /api/agency/link-token`, `POST /api/agency/exchange`, `GET /api/agency/data`, `POST /api/agency/applications`, `GET /api/agency/applications/{id}` |
| Slate Connect | `GET /api/connect/session`, `POST /api/connect/login`, `POST /api/connect/consent` |
| Citizen dashboard | `GET /api/me`, `/api/me/sources`, `/api/me/applications`, `/api/me/consents`, `POST /api/me/consents/{id}/revoke`, `GET /api/me/audit` |

Token flow (Plaid-style): link token → citizen consents → single-use public token →
agency exchanges it for an access token → `GET /agency/data` returns **only** the
consented categories. Revoking a consent makes further data requests fail with 403
(and the denial is audit-logged).
