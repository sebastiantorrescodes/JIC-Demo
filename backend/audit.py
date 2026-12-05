from __future__ import annotations

from store import db, new_id, now_iso


def log(
    event: str,
    *,
    user_id: str | None,
    agency_id: str | None = None,
    actor: str = "system",
    details: dict | None = None,
) -> None:
    db.insert(
        "audit_log",
        {
            "id": new_id(),
            "user_id": user_id,
            "agency_id": agency_id,
            "event": event,
            "actor": actor,
            "details": details or {},
            "created_at": now_iso(),
        },
    )
