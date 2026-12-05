"""Slate Connect: the consent flow the citizen goes through inside the modal."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import audit
from auth import current_user, issue_session, login, new_token, public_user
from seed_data import SCOPES
from sources import verify_scopes
from store import db, new_id, now_iso

router = APIRouter(prefix="/api/connect", tags=["connect"])

LINK_TOKEN_TTL = timedelta(minutes=30)


def _load_link(link_token: str) -> dict:
    link = db.get("link_tokens", token=link_token)
    if not link:
        raise HTTPException(404, "Unknown link token")
    created = datetime.fromisoformat(link["created_at"])
    if link["used"] or datetime.now(timezone.utc) - created > LINK_TOKEN_TTL:
        raise HTTPException(410, "This Slate session has expired. Please start again.")
    return link


def _source_for_scope() -> dict[str, dict]:
    out = {}
    for s in db.select("data_sources"):
        for scope in s["provides"]:
            out[scope] = {"id": s["id"], "name": s["name"], "kind": s["kind"]}
    return out


@router.get("/session")
def session(link_token: str):
    link = _load_link(link_token)
    agency = db.get("agencies", id=link["agency_id"])
    by_scope = _source_for_scope()
    return {
        "agency": {k: agency[k] for k in ("id", "name", "program", "short")},
        "scopes": [
            {
                "id": s,
                **SCOPES[s],
                "reason": agency["reasons"].get(s, ""),
                "required": s in agency["required_scopes"],
                "source": by_scope.get(s),
            }
            for s in link["scopes"]
        ],
    }


class LoginBody(BaseModel):
    email: str
    password: str


@router.post("/login")
def connect_login(body: LoginBody):
    user = login(body.email, body.password)
    audit.log("auth.login", user_id=user["id"], actor="citizen")
    return {"session_token": issue_session(user["id"]), "user": public_user(user)}


class ConsentBody(BaseModel):
    link_token: str
    scopes: list[str]


@router.post("/consent")
def consent(body: ConsentBody, user: dict = Depends(current_user)):
    link = _load_link(body.link_token)
    agency = db.get("agencies", id=link["agency_id"])
    requested = set(link["scopes"])
    chosen = [s for s in link["scopes"] if s in set(body.scopes)]
    if not set(body.scopes) <= requested:
        raise HTTPException(400, "Consent includes data the agency did not request")
    missing = [s for s in agency["required_scopes"] if s not in chosen]
    if missing:
        raise HTTPException(400, f"{agency['short']} requires: {', '.join(missing)}")

    previously_verified = {
        r["scope"] for r in db.select("records", user_id=user["id"]) if r["status"] == "verified"
    }
    verified = verify_scopes(user["id"], chosen)

    consent_id = new_id()
    public_token = new_token("public")
    db.insert(
        "consents",
        {
            "id": consent_id,
            "user_id": user["id"],
            "agency_id": agency["id"],
            "scopes": list(verified.keys()),
            "status": "active",
            "public_token": public_token,
            "public_token_used": False,
            "access_count": 0,
            "created_at": now_iso(),
            "revoked_at": None,
            "last_accessed_at": None,
        },
    )
    db.update("link_tokens", {"used": True}, token=body.link_token)
    audit.log(
        "records.verified",
        user_id=user["id"],
        agency_id=agency["id"],
        details={"sources": sorted({v["source_name"] for v in verified.values()})},
    )
    audit.log(
        "consent.granted",
        user_id=user["id"],
        agency_id=agency["id"],
        actor="citizen",
        details={"consent_id": consent_id, "scopes": list(verified.keys())},
    )
    return {
        "public_token": public_token,
        "verified": [
            {
                "scope": s,
                "label": SCOPES[s]["label"],
                "source_name": v["source_name"],
                "verified_at": v["verified_at"],
                "reused": s in previously_verified,
            }
            for s, v in verified.items()
        ],
    }
