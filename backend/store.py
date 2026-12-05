"""Tiny storage layer.

Uses Supabase when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are set, otherwise an
in-memory store (handy for tests and for demoing before Supabase is configured).
Both expose the same handful of methods; callers pass equality filters as kwargs.
"""

from __future__ import annotations

import copy
import os
import uuid
from datetime import datetime, timezone
from threading import Lock
from typing import Any

from dotenv import load_dotenv

load_dotenv()

# Delete order respects foreign keys (children first).
TABLES = [
    "audit_log",
    "applications",
    "access_tokens",
    "consents",
    "link_tokens",
    "records",
    "users",
    "data_sources",
    "agencies",
]
PRIMARY_KEYS = {"link_tokens": "token", "access_tokens": "token"}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


class MemoryStore:
    backend = "memory"

    def __init__(self) -> None:
        self.tables: dict[str, list[dict]] = {t: [] for t in TABLES}
        self._application_lock = Lock()

    def insert(self, table: str, row: dict) -> dict:
        self.tables[table].append(copy.deepcopy(row))
        return copy.deepcopy(row)

    def insert_application_once(self, row: dict) -> dict | None:
        with self._application_lock:
            previous = self.get("applications", id=row["id"])
            if previous is None:
                self.insert("applications", row)
            return previous

    def select(self, table: str, **eq: Any) -> list[dict]:
        return [
            copy.deepcopy(r)
            for r in self.tables[table]
            if all(r.get(k) == v for k, v in eq.items())
        ]

    def update(self, table: str, values: dict, **eq: Any) -> list[dict]:
        out = []
        for r in self.tables[table]:
            if all(r.get(k) == v for k, v in eq.items()):
                r.update(copy.deepcopy(values))
                out.append(copy.deepcopy(r))
        return out

    def delete_all(self, table: str) -> None:
        self.tables[table] = []

    def get(self, table: str, **eq: Any) -> dict | None:
        rows = self.select(table, **eq)
        return rows[0] if rows else None


class SupabaseStore:
    backend = "supabase"

    def __init__(self, url: str, key: str) -> None:
        from supabase import create_client

        self.client = create_client(url, key)

    def _filtered(self, query, eq: dict):
        for k, v in eq.items():
            query = query.is_(k, "null") if v is None else query.eq(k, v)
        return query

    def insert(self, table: str, row: dict) -> dict:
        res = self.client.table(table).insert(row).execute()
        return res.data[0]

    def insert_application_once(self, row: dict) -> dict | None:
        result = self.client.table("applications").upsert(
            row, on_conflict="id", ignore_duplicates=True,
        ).execute()
        return None if result.data else self.get("applications", id=row["id"])

    def select(self, table: str, **eq: Any) -> list[dict]:
        q = self._filtered(self.client.table(table).select("*"), eq)
        return q.execute().data

    def update(self, table: str, values: dict, **eq: Any) -> list[dict]:
        q = self._filtered(self.client.table(table).update(values), eq)
        return q.execute().data

    def delete_all(self, table: str) -> None:
        pk = PRIMARY_KEYS.get(table, "id")
        # PostgREST requires a filter on delete; this matches every row.
        self.client.table(table).delete().not_.is_(pk, "null").execute()

    def get(self, table: str, **eq: Any) -> dict | None:
        rows = self.select(table, **eq)
        return rows[0] if rows else None


def _make_store():
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if url and key:
        return SupabaseStore(url, key)
    print("[slate] SUPABASE_URL not set - using in-memory store (data resets on restart)")
    return MemoryStore()


db = _make_store()

# Applicant-private self-check answers used only for citizen-side benefit estimates.
# Never stored in agency-accessible tables or returned by /api/agency/* endpoints.
private_estimate_answers: dict[str, dict[str, Any]] = {}


def get_estimate_answers(user_id: str) -> dict[str, Any]:
    base = {"shared_meals": None, "monthly_rent": None, "utilities_separate": None}
    saved = private_estimate_answers.get(user_id)
    return {**base, **copy.deepcopy(saved)} if saved else base


def set_estimate_answers(user_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    cur = get_estimate_answers(user_id)
    for k in ("shared_meals", "monthly_rent", "utilities_separate"):
        if k in patch:
            cur[k] = patch[k]
    private_estimate_answers[user_id] = cur
    return copy.deepcopy(cur)


def seed(reset: bool = True) -> None:
    """Load the fictional demo data. With reset, wipes every table first."""
    import seed_data as s

    if reset:
        private_estimate_answers.clear()
        for t in TABLES:
            db.delete_all(t)
    for a in s.AGENCIES:
        db.insert("agencies", a)
    for src in s.DATA_SOURCES:
        db.insert("data_sources", src)
    for u in s.USERS:
        db.insert("users", {**u, "created_at": "2026-06-02T15:04:00+00:00"})
    for r in s.RAW_RECORDS:
        db.insert(
            "records",
            {
                "id": new_id(),
                "user_id": s.DEMO_USER_ID,
                "source_id": r["source_id"],
                "scope": r["scope"],
                "raw": r["payload"],
                "normalized": None,
                "status": "unverified",
                "verified_at": None,
            },
        )


if isinstance(db, MemoryStore):
    seed()
