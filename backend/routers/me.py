"""Citizen dashboard API (requires a Slate session)."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import audit
from auth import current_user, public_user
from estimates import build_estimates
from routers.agency import application_view
from seed_data import SCOPES
from store import db, now_iso, set_estimate_answers

router = APIRouter(prefix="/api/me", tags=["citizen"])


def _agencies() -> dict[str, dict]:
    return {a["id"]: a for a in db.select("agencies")}


@router.get("")
def me(user: dict = Depends(current_user)):
    sources = {s["id"]: s for s in db.select("data_sources")}
    records = sorted(db.select("records", user_id=user["id"]), key=lambda r: list(SCOPES).index(r["scope"]))
    return {
        "user": public_user(user),
        "records": [
            {
                "scope": r["scope"],
                "label": SCOPES[r["scope"]]["label"],
                "source_name": sources[r["source_id"]]["name"],
                "status": r["status"],
                "verified_at": r["verified_at"],
                "data": r["normalized"],
            }
            for r in records
        ],
    }


@router.get("/sources")
def my_sources(user: dict = Depends(current_user)):
    records = db.select("records", user_id=user["id"])
    out = []
    for s in db.select("data_sources"):
        mine = [r for r in records if r["source_id"] == s["id"]]
        verified = [r["verified_at"] for r in mine if r["verified_at"]]
        out.append(
            {
                **s,
                "provides_labels": [SCOPES[p]["label"] for p in s["provides"]],
                "connected": bool(mine),
                "last_verified_at": max(verified) if verified else None,
            }
        )
    return out


@router.get("/applications")
def my_applications(user: dict = Depends(current_user)):
    apps = [application_view(a) for a in db.select("applications", user_id=user["id"])]
    return sorted(apps, key=lambda a: a["submitted_at"], reverse=True)


@router.get("/consents")
def my_consents(user: dict = Depends(current_user)):
    agencies = _agencies()
    out = []
    for c in db.select("consents", user_id=user["id"]):
        a = agencies[c["agency_id"]]
        out.append(
            {
                **{k: c[k] for k in ("id", "status", "scopes", "created_at", "revoked_at", "last_accessed_at", "access_count")},
                "scope_labels": [SCOPES[s]["label"] for s in c["scopes"]],
                "agency": {k: a[k] for k in ("id", "name", "program", "short")},
            }
        )
    return sorted(out, key=lambda c: c["created_at"], reverse=True)


@router.post("/consents/{consent_id}/revoke")
def revoke(consent_id: str, user: dict = Depends(current_user)):
    consent = db.get("consents", id=consent_id, user_id=user["id"])
    if not consent:
        raise HTTPException(404, "Permission not found")
    if consent["status"] == "revoked":
        return {"ok": True}
    db.update("consents", {"status": "revoked", "revoked_at": now_iso()}, id=consent_id)
    audit.log(
        "consent.revoked",
        user_id=user["id"],
        agency_id=consent["agency_id"],
        actor="citizen",
        details={"consent_id": consent_id, "scopes": consent["scopes"]},
    )
    return {"ok": True}


@router.get("/audit")
def my_audit(user: dict = Depends(current_user)):
    agencies = _agencies()
    entries = db.select("audit_log", user_id=user["id"])
    for e in entries:
        a = agencies.get(e["agency_id"]) if e["agency_id"] else None
        e["agency"] = {"name": a["name"], "short": a["short"]} if a else None
    return sorted(entries, key=lambda e: e["created_at"], reverse=True)


class EstimateAnswersBody(BaseModel):
    shared_meals: Literal["yes", "no"] | None = Field(default=None)
    monthly_rent: float | None = Field(default=None, ge=0, le=50000)
    utilities_separate: Literal["yes", "included"] | None = Field(default=None)


@router.get("/estimates")
def my_estimates(user: dict = Depends(current_user)):
    """Applicant-only benefit eligibility estimates. Never exposed to agencies."""
    return build_estimates(user["id"])


@router.put("/estimates/answers")
def update_estimate_answers(body: EstimateAnswersBody, user: dict = Depends(current_user)):
    """Save optional private self-check answers used only in the citizen's dashboard."""
    patch = body.model_dump(exclude_unset=True)
    set_estimate_answers(user["id"], patch)
    return build_estimates(user["id"])
