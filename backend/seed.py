"""Reset Supabase to a clean demo state:  python seed.py

Wipes every Slate table and loads the fictional seed data. Requires
SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.
"""

import store

if __name__ == "__main__":
    if store.db.backend != "supabase":
        raise SystemExit("Supabase is not configured (set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env).")
    store.seed(reset=True)
    print("Seeded Supabase with demo data.")
