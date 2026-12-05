"""Focused API tests for the structured DOH-4220 & Supplement A Medicaid application."""

import os

os.environ["SUPABASE_URL"] = ""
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


def _base_medicaid_payload():
    return {
        "schema_version": "doh-4220-v1",
        "sectionA": {
            "firstName": "Maria",
            "middleInitial": "E",
            "lastName": "Alvarez",
            "primaryPhone": "(555) 014-4821",
            "isHomeless": False,
            "homeStreet": "1420 Juniper Ave",
            "homeCity": "Lakeview",
            "homeState": "CO",
            "homeZip": "80999",
        },
        "sectionB": {
            "householdMembers": [
                {
                    "id": "member_1",
                    "fullLegalName": "Maria Elena Alvarez",
                    "dateOfBirth": "1989-03-14",
                    "sex": "female",
                    "isApplying": "yes",
                    "relationshipToBox1": "SELF",
                    "citizenshipStatus": "us_citizen",
                }
            ],
            "anyoneInHouseholdVeteran": "no",
        },
        "sectionC": {
            "noEarningsFromWork": False,
            "earnings": [{"id": "e1", "personName": "Maria Elena Alvarez", "amountBeforeTaxes": "992.31"}],
        },
        "sectionD": {
            "hasMedicare": "no",
            "applyingForMspOnly": False,
            "hasOtherCommercialInsurance": "no",
            "jobOffersHealthInsurance": "no",
        },
        "sectionE": {"monthlyHousingPayment": "1150.00", "paysWaterSeparately": "no", "receivesFreeHousingAsPay": "no"},
        "sectionF": {"inFacilityOrNursingHome": "no", "isBlindDisabledOrChronicallyIll": "no"},
        "sectionG": {"hasRecentMedicalBills": "no", "hasOlderUnpaidMedicalBills": "no"},
        "sectionH": {"spouseOrParentDeceased": "no", "parentLivesOutsideHome": "no", "marriedToSpouseOutsideHome": "no"},
        "sectionI": {"aianOptOutOfHealthPlan": False, "choices": {}},
        "supplementA": None,
        "sectionJ": {
            "readTermsAndRights": True,
            "adultSignatures": [
                {"id": "sig_1", "signerLabel": "Maria Elena Alvarez", "signatureName": "Maria Elena Alvarez", "dateSigned": "2026-12-04"}
            ],
        },
    }


def test_standard_medicaid_submission_omits_form_payload():
    r = client.post(
        "/api/agency/applications",
        json={"agency_id": "medicaid", "form": _base_medicaid_payload(), "uploaded_documents": ["lease.pdf"]},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["confirmation_number"].startswith("MEDI-")
    assert "form" not in body
    assert body["summary"] == {
        "schema_version": "doh-4220-v1",
        "msp_only": False,
        "supplement_a_included": False,
        "nursing_home_included": False,
        "applicants_count": 1,
    }

    lookup = client.get(f"/api/agency/applications/{body['id']}")
    assert lookup.status_code == 200
    assert "form" not in lookup.json()
    assert lookup.json()["summary"]["applicants_count"] == 1


def test_msp_only_skips_sections_e_f_and_supplement_a():
    payload = _base_medicaid_payload()
    payload["sectionB"]["householdMembers"][0]["dateOfBirth"] = "1958-01-10"
    payload["sectionD"]["hasMedicare"] = "yes"
    payload["sectionD"]["applyingForMspOnly"] = True
    payload["sectionE"] = None
    payload["sectionF"] = None
    payload["supplementA"] = None

    r = client.post(
        "/api/agency/applications",
        json={"agency_id": "medicaid", "form": payload, "uploaded_documents": ["medicare-card.pdf"]},
    )
    assert r.status_code == 200, r.text
    summary = r.json()["summary"]
    assert summary["msp_only"] is True
    assert summary["supplement_a_included"] is False
    assert summary["nursing_home_included"] is False


def test_supplement_a_required_and_spouse_signature_enforced():
    payload = _base_medicaid_payload()
    payload["sectionB"]["householdMembers"][0]["dateOfBirth"] = "1957-04-01"
    payload["sectionB"]["householdMembers"].append(
        {
            "id": "member_2",
            "fullLegalName": "Clara Vance",
            "dateOfBirth": "1960-05-05",
            "sex": "female",
            "isApplying": "no",
            "relationshipToBox1": "Spouse",
            "citizenshipStatus": "us_citizen",
        }
    )
    payload["sectionF"]["isBlindDisabledOrChronicallyIll"] = "yes"

    # Missing Supplement A should fail with 422
    r_missing = client.post("/api/agency/applications", json={"agency_id": "medicaid", "form": payload})
    assert r_missing.status_code == 422
    assert "Supplement A" in r_missing.json()["detail"]

    # Add Supplement A (A-E) without spouse signature -> fails
    payload["supplementA"] = {
        "sectionA": {"applicants": [{"legalFirstName": "Arthur", "legalLastName": "Vance"}], "hasSpouseNotListedAbove": "no"},
        "sectionB": {"careServiceType": "community_ltc"},
        "sectionC": {"noBankAccounts": True},
        "sectionD": {"ownsHomeOrLifeEstate": "no"},
        "sectionE": {"ownsOtherRealProperty": "no"},
    }
    payload["sectionJ"]["suppCertificationAgreed"] = True
    payload["sectionJ"]["suppApplicantSignature"] = "Arthur Vance"
    payload["sectionJ"]["suppApplicantDate"] = "2026-12-04"
    r_no_spouse = client.post("/api/agency/applications", json={"agency_id": "medicaid", "form": payload})
    assert r_no_spouse.status_code == 422
    assert "spouse signature" in r_no_spouse.json()["detail"].lower()

    # Add spouse signature -> succeeds
    payload["sectionJ"]["suppSpouseSignature"] = "Clara Vance"
    payload["sectionJ"]["suppSpouseDate"] = "2026-12-04"
    r_ok = client.post("/api/agency/applications", json={"agency_id": "medicaid", "form": payload})
    assert r_ok.status_code == 200, r_ok.text
    assert r_ok.json()["summary"]["supplement_a_included"] is True
    assert r_ok.json()["summary"]["nursing_home_included"] is False


def test_supplement_a_nursing_home_enforces_sections_f_and_g():
    payload = _base_medicaid_payload()
    payload["sectionB"]["householdMembers"][0]["dateOfBirth"] = "1952-02-11"
    payload["sectionF"]["inFacilityOrNursingHome"] = "yes"
    payload["supplementA"] = {
        "sectionA": {"applicants": [{"legalFirstName": "Eleanor", "legalLastName": "Vance"}], "spouseDeceased": "yes"},
        "sectionB": {"careServiceType": "nursing_home"},
        "sectionC": {"noBankAccounts": True},
        "sectionD": {"ownsHomeOrLifeEstate": "yes"},
        "sectionE": {"ownsOtherRealProperty": "no"},
    }
    payload["sectionJ"]["suppCertificationAgreed"] = True
    payload["sectionJ"]["suppApplicantSignature"] = "David Vance"
    payload["sectionJ"]["suppApplicantDate"] = "2026-12-04"

    # Missing F and G fails
    r_fail = client.post("/api/agency/applications", json={"agency_id": "medicaid", "form": payload})
    assert r_fail.status_code == 422
    assert "Section F" in r_fail.json()["detail"]
    assert "Section G" in r_fail.json()["detail"]

    # Adding F and G passes
    payload["supplementA"]["sectionF"] = {"transferredAssets60Months": "no", "gaveFacilityDeposit": "no"}
    payload["supplementA"]["sectionG"] = {"filedUsTaxReturnsLast4Years": "yes"}
    r_ok = client.post("/api/agency/applications", json={"agency_id": "medicaid", "form": payload})
    assert r_ok.status_code == 200, r_ok.text
    assert r_ok.json()["summary"]["nursing_home_included"] is True


def test_legacy_and_other_programs_remain_compatible():
    # SNAP keeps returning form
    r_snap = client.post("/api/agency/applications", json={"agency_id": "snap", "form": {"full_name": "Test User"}})
    assert r_snap.status_code == 200
    assert r_snap.json()["form"] == {"full_name": "Test User"}

    # Legacy flat Medicaid payload remains accepted and readable
    r_legacy = client.post("/api/agency/applications", json={"agency_id": "medicaid", "form": {"full_name": "Legacy"}})
    assert r_legacy.status_code == 200
    assert r_legacy.json()["form"] == {"full_name": "Legacy"}
