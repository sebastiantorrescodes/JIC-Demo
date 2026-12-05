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
