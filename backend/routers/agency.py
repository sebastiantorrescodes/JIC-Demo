"""Agency-facing API: what a government application integrates with.

In production these calls would come from the agency's backend with a client
secret; for the demo the simulated portal calls them from the browser.
"""

from __future__ import annotations

import secrets
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

import audit
from auth import bearer, new_token
from medicaid_validation import (
    build_medicaid_summary,
    is_structured_medicaid_form,
    validate_medicaid_form,
)
from seed_data import DEMO_USER_ID, SCOPES
from snap_validation import SNAP_SCHEMA_VERSION, validate_snap_form
from sources import verify_scopes
from store import db, new_id, now_iso

router = APIRouter(prefix="/api/agency", tags=["agency"])

UNDER_REVIEW_AFTER_S = 20


class LinkTokenBody(BaseModel):
    agency_id: str


@router.post("/link-token")
def create_link_token(body: LinkTokenBody):
    agency = db.get("agencies", id=body.agency_id)
    if not agency:
        raise HTTPException(404, "Unknown agency")
    token = new_token("link")
    db.insert(
        "link_tokens",
        {
            "token": token,
            "agency_id": agency["id"],
            "scopes": agency["requested_scopes"],
            "used": False,
            "created_at": now_iso(),
        },
    )
    return {"link_token": token}


class ExchangeBody(BaseModel):
    public_token: str


@router.post("/exchange")
def exchange(body: ExchangeBody):
    consent = db.get("consents", public_token=body.public_token)
    if not consent or consent["public_token_used"]:
        raise HTTPException(400, "Invalid or already-used public token")
    db.update("consents", {"public_token_used": True}, id=consent["id"])
    token = new_token("access")
    db.insert(
        "access_tokens",
        {
            "token": token,
            "consent_id": consent["id"],
            "agency_id": consent["agency_id"],
            "created_at": now_iso(),
        },
    )
    audit.log(
        "token.exchanged",
        user_id=consent["user_id"],
        agency_id=consent["agency_id"],
        actor="agency",
        details={"consent_id": consent["id"]},
    )
    return {"access_token": token, "consent_id": consent["id"]}


def _consent_for(access_token: str) -> dict:
    tok = db.get("access_tokens", token=access_token)
    if not tok:
        raise HTTPException(401, "Invalid access token")
    consent = db.get("consents", id=tok["consent_id"])
    if consent["status"] != "active":
        audit.log(
            "data.access_denied",
            user_id=consent["user_id"],
            agency_id=consent["agency_id"],
            actor="agency",
            details={"consent_id": consent["id"], "reason": "consent revoked"},
        )
        raise HTTPException(403, "The citizen has revoked access for this agency")
    return consent


@router.get("/data")
def get_data(authorization: str | None = Header(default=None)):
    consent = _consent_for(bearer(authorization))
    verified = verify_scopes(consent["user_id"], consent["scopes"])
    db.update(
        "consents",
        {"last_accessed_at": now_iso(), "access_count": consent["access_count"] + 1},
        id=consent["id"],
    )
    audit.log(
        "data.accessed",
        user_id=consent["user_id"],
        agency_id=consent["agency_id"],
        actor="agency",
        details={"consent_id": consent["id"], "scopes": consent["scopes"]},
    )
    # Only the consented scopes are ever returned.
    response = {
        "consent_id": consent["id"],
        "data": {
            s: {
                **v["data"],
                "_verified_by": v["source_name"],
                "_verified_at": v["verified_at"],
            }
            for s, v in verified.items()
            if s in consent["scopes"]
        },
    }
    if (
        consent["agency_id"] == "medicaid"
        and consent["user_id"] == DEMO_USER_ID
        and {"identity", "residency", "household", "income", "tax"} <= response["data"].keys()
    ):
        response["medicaid_demo_profile"] = "standard_family"
    if (
        consent["agency_id"] == "snap"
        and consent["user_id"] == DEMO_USER_ID
        and {"identity", "residency", "household", "employment", "income"} <= response["data"].keys()
    ):
        response["snap_demo_profile"] = "alvarez_family"
    return response


class ApplicationBody(BaseModel):
    agency_id: str
    form: dict
    uploaded_documents: list[str] = []
    request_id: UUID | None = None


def application_view(app: dict) -> dict:
    status = app["status"]
    if status == "submitted":
        age = datetime.now(timezone.utc) - datetime.fromisoformat(app["submitted_at"])
        if age.total_seconds() > UNDER_REVIEW_AFTER_S:
            status = "under_review"
    agency = db.get("agencies", id=app["agency_id"])
    view = {
        **app,
        "status": status,
        "agency": {k: agency[k] for k in ("id", "name", "program", "short")},
        "verified_scope_labels": [SCOPES[s]["label"] for s in app["verified_scopes"]],
    }
    if app["agency_id"] == "medicaid" and is_structured_medicaid_form(app.get("form")):
        view["summary"] = build_medicaid_summary(app["form"])
        view.pop("form", None)
    if app["agency_id"] == "snap" and app["form"].get("schema_version") == SNAP_SCHEMA_VERSION:
        view["summary"] = {key: app["form"][key] for key in ("schema_version", "form_id", "filing_stage")}
        view.pop("form", None)
    return view


@router.post("/applications")
def submit_application(body: ApplicationBody, authorization: str | None = Header(default=None)):
    agency = db.get("agencies", id=body.agency_id)
    if not agency:
        raise HTTPException(404, "Unknown agency")
    if agency["id"] == "medicaid" and is_structured_medicaid_form(body.form):
        validation_errors = validate_medicaid_form(body.form)
        if validation_errors:
            raise HTTPException(422, "; ".join(validation_errors))
    structured_snap = agency["id"] == "snap" and "schema_version" in body.form
    if structured_snap:
        validation_errors = validate_snap_form(body.form)
        if validation_errors:
            raise HTTPException(422, "; ".join(validation_errors))
    consent = None
    if authorization:
        consent = _consent_for(bearer(authorization))
        if consent["agency_id"] != agency["id"]:
            raise HTTPException(403, "Access token belongs to a different agency")
    request_id = str(body.request_id) if structured_snap and body.request_id else None
    app_id = request_id or new_id()
    row = {
        "id": app_id,
        "user_id": consent["user_id"] if consent else None,
        "agency_id": agency["id"],
        "consent_id": consent["id"] if consent else None,
        "confirmation_number": f"{agency['short'].upper()[:4]}-{secrets.randbelow(900000) + 100000}",
        "status": "submitted",
        "method": "slate" if consent else "manual",
        "verified_scopes": consent["scopes"] if consent else [],
        "uploaded_documents": body.uploaded_documents,
        "form": body.form,
        "submitted_at": now_iso(),
    }
    if request_id:
        existing = db.insert_application_once(row)
        if existing is not None:
            if any(existing[key] != row[key] for key in ("agency_id", "consent_id", "form", "uploaded_documents")):
                raise HTTPException(409, "This filing reference was already used.")
            return application_view(existing)
    else:
        db.insert("applications", row)
    if consent:
        audit.log(
            "application.submitted",
            user_id=consent["user_id"],
            agency_id=agency["id"],
            actor="agency",
            details={"application_id": app_id, "confirmation_number": row["confirmation_number"]},
        )
    return application_view(row)


@router.get("/applications/{app_id}")
def get_application(app_id: str):
    app = db.get("applications", id=app_id)
    if not app:
        raise HTTPException(404, "Application not found")
    return application_view(app)
