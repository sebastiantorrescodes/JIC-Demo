"""End-to-end API flow against the in-memory store."""

import os

os.environ["SUPABASE_URL"] = ""  # empty (not unset) so load_dotenv() does not fill it from .env
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import sources  # noqa: E402
import store  # noqa: E402
from main import app  # noqa: E402

sources.SIMULATED_LATENCY_S = 0
client = TestClient(app)


@pytest.fixture(autouse=True)
def reset():
    store.seed(reset=True)


def login():
    r = client.post("/api/connect/login", json={"email": "maria@example.com", "password": "slate-demo"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['session_token']}"}


def connect(agency_id, scopes, session):
    link = client.post("/api/agency/link-token", json={"agency_id": agency_id}).json()["link_token"]
    r = client.post("/api/connect/consent", json={"link_token": link, "scopes": scopes}, headers=session)
    assert r.status_code == 200, r.text
    ex = client.post("/api/agency/exchange", json={"public_token": r.json()["public_token"]}).json()
    return {"Authorization": f"Bearer {ex['access_token']}"}, ex["consent_id"]


def test_bad_login():
    r = client.post("/api/connect/login", json={"email": "maria@example.com", "password": "nope"})
    assert r.status_code == 401


def test_agency_only_gets_consented_scopes():
    session = login()
    agency_auth, _ = connect("snap", ["identity", "income"], session)
    data = client.get("/api/agency/data", headers=agency_auth).json()["data"]
    assert set(data) == {"identity", "income"}
    assert data["identity"]["full_name"] == "Maria Elena Alvarez"
    assert data["income"]["monthly_gross"] == 2150.01


def test_required_scope_enforced_and_unrequested_rejected():
    session = login()
    link = client.post("/api/agency/link-token", json={"agency_id": "snap"}).json()["link_token"]
    r = client.post("/api/connect/consent", json={"link_token": link, "scopes": ["income"]}, headers=session)
    assert r.status_code == 400
    r = client.post("/api/connect/consent", json={"link_token": link, "scopes": ["identity", "tax"]}, headers=session)
    assert r.status_code == 400


def test_public_token_single_use():
    session = login()
    link = client.post("/api/agency/link-token", json={"agency_id": "snap"}).json()["link_token"]
    pt = client.post("/api/connect/consent", json={"link_token": link, "scopes": ["identity"]}, headers=session).json()["public_token"]
    assert client.post("/api/agency/exchange", json={"public_token": pt}).status_code == 200
    assert client.post("/api/agency/exchange", json={"public_token": pt}).status_code == 400


def test_revoke_blocks_future_access_and_is_audited():
    session = login()
    agency_auth, consent_id = connect("snap", ["identity", "residency"], session)
    r = client.post("/api/agency/applications", json={"agency_id": "snap", "form": {"x": 1}}, headers=agency_auth)
    assert r.status_code == 200 and r.json()["method"] == "slate"

    assert client.post(f"/api/me/consents/{consent_id}/revoke", headers=session).status_code == 200
    assert client.get("/api/agency/data", headers=agency_auth).status_code == 403

    events = [e["event"] for e in client.get("/api/me/audit", headers=session).json()]
    assert "consent.revoked" in events and "data.access_denied" in events
    apps = client.get("/api/me/applications", headers=session).json()
    assert len(apps) == 1 and apps[0]["agency"]["short"] == "SNAP"


def test_second_program_reuses_verified_records():
    session = login()
    connect("snap", ["identity", "residency", "income"], session)
    link = client.post("/api/agency/link-token", json={"agency_id": "medicaid"}).json()["link_token"]
    r = client.post(
        "/api/connect/consent",
        json={"link_token": link, "scopes": ["identity", "income", "tax"]},
        headers=session,
    ).json()
    reused = {v["scope"]: v["reused"] for v in r["verified"]}
    assert reused == {"identity": True, "income": True, "tax": False}


def test_medicaid_demo_profile_requires_all_medicaid_scopes():
    session = login()
    scopes = ["identity", "residency", "household", "income", "tax"]
    auth, _ = connect("medicaid", scopes, session)
    payload = client.get("/api/agency/data", headers=auth).json()
    assert payload["medicaid_demo_profile"] == "standard_family"
    assert set(payload["data"]) == set(scopes)

    auth, _ = connect("medicaid", ["identity", "income"], session)
    payload = client.get("/api/agency/data", headers=auth).json()
    assert "medicaid_demo_profile" not in payload
    assert set(payload["data"]) == {"identity", "income"}

    auth, _ = connect("housing", scopes, session)
    payload = client.get("/api/agency/data", headers=auth).json()
    assert "medicaid_demo_profile" not in payload


def test_snap_demo_profile_requires_full_snap_consent():
    auth, _ = connect("snap", ["identity", "income"], login())
    payload = client.get("/api/agency/data", headers=auth).json()
    assert "snap_demo_profile" not in payload
    assert set(payload["data"]) == {"identity", "income"}

    scopes = ["identity", "residency", "household", "employment", "income"]
    auth, _ = connect("snap", scopes, login())
    payload = client.get("/api/agency/data", headers=auth).json()
    assert payload["snap_demo_profile"] == "alvarez_family"
    assert set(payload["data"]) == set(scopes)


def test_snap_initial_filing_retries_and_does_not_expose_answers():
    from uuid import uuid4

    payload = {
        "agency_id": "snap",
        "request_id": str(uuid4()),
        "form": {
            "schema_version": "snap-v1",
            "form_id": "LDSS-4826",
            "filing_stage": "initial",
            "answers": {"name": "Fictional Applicant", "noAddress": "Yes", "filingType": "Applying", "filingMode": "File now"},
            "signatures": {"filingSignature": "Fictional Applicant", "filingDate": "2026-01-01"},
        },
    }
    for _ in range(2):
        response = client.post("/api/agency/applications", json=payload)
        assert response.status_code == 200, response.text
        assert response.json()["id"] == payload["request_id"]
        assert response.json()["summary"]["filing_stage"] == "initial"
        assert "form" not in response.json()
    assert len(store.db.select("applications")) == 1
    read = client.get(f"/api/agency/applications/{payload['request_id']}")
    assert "form" not in read.json()

    payload["form"]["signatures"]["filingSignature"] = "Someone Else"
    assert client.post("/api/agency/applications", json=payload).status_code == 409


def test_snap_rejects_unsigned_and_incomplete_recertification():
    payload = {
        "agency_id": "snap",
        "form": {
            "schema_version": "snap-v1",
            "form_id": "LDSS-5166",
            "filing_stage": "initial",
            "answers": {"filingType": "Recertifying", "name": "A Person", "noAddress": "Yes"},
            "signatures": {"filingSignature": "A Person", "filingDate": "2026-01-01"},
        },
    }
    response = client.post("/api/agency/applications", json=payload)
    assert response.status_code == 422
    assert "recertification" in response.json()["detail"].lower()

    payload["form"]["filing_stage"] = "complete"
    payload["form"]["signatures"] = {}
    response = client.post("/api/agency/applications", json=payload)
    assert response.status_code == 422
    assert "certification" in response.json()["detail"].lower()


def test_snap_representative_certification_matches_form_rules():
    form = {
        "schema_version": "snap-v1",
        "form_id": "LDSS-5166",
        "filing_stage": "complete",
        "answers": {
            "filingType": "Recertifying", "name": "A Person", "noAddress": "Yes",
            "person.self.dob": "1940-02-01", "citizen": "Yes", "nyResident": "No",
            "helped": "No", "alternativeNotice": "No", "applicantDisability": "No",
            "care": "No", "medicalBills": "No", "heat": "No", "cooling": "No",
            "coolingFee": "No", "utilities": "No", "phoneService": "No",
            "representative": "Yes", "representativeApplying": "Yes",
            "representativeName": "Authorized Person", "representativePhone": "555-0100",
            "representativeAddress": "1 Demo Street", "representativeInstitution": "No",
            "writtenDesignation": "No",
        },
        "signatures": {
            "certification": "Yes", "representativeSignature": "Authorized Person",
            "representativeDate": "2026-01-01",
        },
    }
    response = client.post("/api/agency/applications", json={"agency_id": "snap", "form": form})
    assert response.status_code == 422
    assert "applicant" in response.json()["detail"].lower()

    form["answers"]["writtenDesignation"] = "Yes"
    response = client.post("/api/agency/applications", json={"agency_id": "snap", "form": form})
    assert response.status_code == 200, response.text
    assert response.json()["summary"]["form_id"] == "LDSS-5166"
    assert "form" not in response.json()


def test_applicant_only_estimates_and_agency_isolation():
    assert client.get("/api/me/estimates").status_code == 401

    session = login()
    initial = client.get("/api/me/estimates", headers=session)
    assert initial.status_code == 200
    body = initial.json()
    progs = {p["id"]: p for p in body["programs"]}
    assert [p["id"] for p in body["programs"]] == ["medicaid", "snap", "housing"]
    assert progs["medicaid"]["status_label"] == "Likely eligible · Ready to apply"
    assert progs["snap"]["status_label"] == "May qualify · 1 question left"
    assert progs["snap"]["ready_count"] == 4 and progs["snap"]["total_count"] == 5
    assert progs["housing"]["status_label"] == "May qualify · 2 details needed"
    assert progs["housing"]["ready_count"] == 4 and progs["housing"]["total_count"] == 6

    # Viewing estimates must not mark unverified records as verified.
    me = client.get("/api/me", headers=session).json()
    assert all(r["status"] == "unverified" for r in me["records"])

    # Answering private questions updates citizen estimates without leaking to agencies.
    updated = client.put(
        "/api/me/estimates/answers",
        headers=session,
        json={"shared_meals": "yes", "monthly_rent": 1180, "utilities_separate": "yes"},
    )
    assert updated.status_code == 200
    u_progs = {p["id"]: p for p in updated.json()["programs"]}
    assert u_progs["snap"]["status_label"] == "Likely eligible · Ready to apply"
    assert u_progs["snap"]["ready_count"] == 5
    assert u_progs["housing"]["status_label"] == "May qualify · Ready to apply"
    assert u_progs["housing"]["ready_count"] == 6

    # Agency tokens cannot read citizen estimates, and agency payloads never include them.
    agency_auth, _ = connect("snap", ["identity", "residency", "household", "employment", "income"], session)
    assert client.get("/api/me/estimates", headers=agency_auth).status_code == 401

    agency_data = client.get("/api/agency/data", headers=agency_auth).json()
    assert "estimates" not in agency_data
    assert "shared_meals" not in str(agency_data)

    app_res = client.post("/api/agency/applications", json={"agency_id": "snap", "form": {"phone": "555"}}, headers=agency_auth).json()
    assert "estimates" not in app_res
    assert "shared_meals" not in str(app_res)

    # Verified scopes now show Verified badges in the citizen's estimate details.
    after_verify = client.get("/api/me/estimates", headers=session).json()
    snap_factors = {f["id"]: f for f in next(p for p in after_verify["programs"] if p["id"] == "snap")["factors"]}
    assert snap_factors["snap_id"]["kind"] == "verified"
    assert snap_factors["snap_id"]["badge_label"] == "✓ Verified · DMV"

    # Demo reset clears private estimate answers.
    assert client.post("/api/demo/reset").status_code == 200
    fresh_session = login()
    reset_est = client.get("/api/me/estimates", headers=fresh_session).json()
    assert reset_est["answers"] == {"shared_meals": None, "monthly_rent": None, "utilities_separate": None}
