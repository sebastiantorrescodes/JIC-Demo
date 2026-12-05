"""Server-side validation and safe summary builder for structured DOH-4220 Medicaid applications."""

from __future__ import annotations

from datetime import date
from typing import Any

MEDICAID_SCHEMA_VERSION = "doh-4220-v1"


def _non_empty(val: Any) -> bool:
    return isinstance(val, str) and bool(val.strip())


def _age_years(dob_iso: str) -> int | None:
    if not _non_empty(dob_iso):
        return None
    try:
        dob = date.fromisoformat(dob_iso[:10])
    except ValueError:
        return None
    today = date.today()
    years = today.year - dob.year
    if (today.month, today.day) < (dob.month, dob.day):
        years -= 1
    return years


def is_structured_medicaid_form(form: Any) -> bool:
    return isinstance(form, dict) and form.get("schema_version") == MEDICAID_SCHEMA_VERSION


def _derive_route(form: dict[str, Any]) -> dict[str, Any]:
    sec_b = form.get("sectionB") or {}
    members = sec_b.get("householdMembers") or []
    applying = [m for m in members if isinstance(m, dict) and m.get("isApplying") == "yes"]

    sec_d = form.get("sectionD") or {}
    sec_f = form.get("sectionF") or {}
    supp_a = form.get("supplementA") or {}

    has_medicare = sec_d.get("hasMedicare") == "yes"
    msp_only = has_medicare and bool(sec_d.get("applyingForMspOnly"))

    any_65_plus = any(
        (age := _age_years(m.get("dateOfBirth", ""))) is not None and age >= 65
        for m in applying
    )
    in_facility = sec_f.get("inFacilityOrNursingHome") == "yes"
    disabled_or_chronic = sec_f.get("isBlindDisabledOrChronicallyIll") == "yes"

    needs_supp_a = (not msp_only) and (
        any_65_plus or has_medicare or in_facility or disabled_or_chronic
    )

    supp_b = supp_a.get("sectionB") if isinstance(supp_a, dict) else None
    care_type = supp_b.get("careServiceType") if isinstance(supp_b, dict) else ""
    needs_nursing_home = needs_supp_a and (in_facility or care_type == "nursing_home")

    supp_a_sec = supp_a.get("sectionA") if isinstance(supp_a, dict) else {}
    has_living_spouse_household = any(
        isinstance(m, dict) and str(m.get("relationshipToBox1", "")).strip().lower() == "spouse"
        for m in members
    )
    has_living_spouse_supp = (
        isinstance(supp_a_sec, dict)
        and supp_a_sec.get("hasSpouseNotListedAbove") == "yes"
        and supp_a_sec.get("spouseDeceased") != "yes"
    )
    spouse_deceased = isinstance(supp_a_sec, dict) and supp_a_sec.get("spouseDeceased") == "yes"
    requires_spouse_sig = (
        needs_supp_a
        and (not spouse_deceased)
        and (has_living_spouse_household or has_living_spouse_supp)
    )

    return {
        "msp_only": msp_only,
        "needs_supp_a": needs_supp_a,
        "needs_nursing_home": needs_nursing_home,
        "requires_spouse_sig": requires_spouse_sig,
        "applicants_count": len(applying),
    }


def validate_medicaid_form(form: dict[str, Any]) -> list[str]:
    """Validate applicable sections and signatures for a versioned DOH-4220 Medicaid payload.

    Returns a list of human-readable error strings (empty if valid).
    """
    errors: list[str] = []
    route = _derive_route(form)

    # Section A
    sec_a = form.get("sectionA")
    if not isinstance(sec_a, dict):
        return ["Missing Section A applicant information."]
    if not _non_empty(sec_a.get("firstName")) or not _non_empty(sec_a.get("lastName")):
        errors.append("Section A requires legal first and last name.")
    if not _non_empty(sec_a.get("primaryPhone")):
        errors.append("Section A requires a primary phone number.")
    if not sec_a.get("isHomeless"):
        if (
            not _non_empty(sec_a.get("homeStreet"))
            or not _non_empty(sec_a.get("homeCity"))
            or not _non_empty(sec_a.get("homeState"))
            or not _non_empty(sec_a.get("homeZip"))
        ):
            errors.append("Section A requires a complete home address unless homeless is checked.")

    # Section B
    sec_b = form.get("sectionB")
    members = sec_b.get("householdMembers") if isinstance(sec_b, dict) else None
    if not isinstance(members, list) or len(members) == 0:
        errors.append("Section B requires at least one household member.")
    else:
        applying = [m for m in members if isinstance(m, dict) and m.get("isApplying") == "yes"]
        if len(applying) == 0:
            errors.append("Section B requires at least one household member applying for health insurance.")
        for idx, m in enumerate(members, start=1):
            if not isinstance(m, dict):
                continue
            if not _non_empty(m.get("fullLegalName")):
                errors.append(f"Section B Person {idx} requires a full legal name.")
            if not _non_empty(m.get("dateOfBirth")):
                errors.append(f"Section B Person {idx} requires a date of birth.")
            if m.get("isApplying") == "yes" and not _non_empty(m.get("citizenshipStatus")):
                errors.append(f"Section B Person {idx} requires citizenship or immigration status.")

    # Section D
    sec_d = form.get("sectionD")
    if not isinstance(sec_d, dict) or sec_d.get("hasMedicare") not in ("yes", "no"):
        errors.append("Section D Question 1 (Medicare) is required.")

    # Sections E & F (required unless MSP-only)
    if not route["msp_only"]:
        sec_f = form.get("sectionF")
        if not isinstance(sec_f, dict):
            errors.append("Section F care needs questions are required for non-MSP applications.")
        else:
            if sec_f.get("inFacilityOrNursingHome") not in ("yes", "no"):
                errors.append("Section F Question 1 is required.")
            if sec_f.get("isBlindDisabledOrChronicallyIll") not in ("yes", "no"):
                errors.append("Section F Question 2 is required.")

    # Section G
    sec_g = form.get("sectionG")
    if not isinstance(sec_g, dict) or sec_g.get("hasRecentMedicalBills") not in ("yes", "no"):
        errors.append("Section G medical bills questions are required.")

    # Conditional Supplement A
    if route["needs_supp_a"]:
        supp_a = form.get("supplementA")
        if not isinstance(supp_a, dict):
            errors.append("Supplement A is required for this applicant profile.")
        else:
            supp_b = supp_a.get("sectionB") or {}
            if supp_b.get("careServiceType") not in ("general_medicaid", "community_ltc", "nursing_home"):
                errors.append("Supplement A Section B care and services selection is required.")
            supp_d = supp_a.get("sectionD") or {}
            if supp_d.get("ownsHomeOrLifeEstate") not in ("yes", "no"):
                errors.append("Supplement A Section D homestead ownership question is required.")
            supp_e = supp_a.get("sectionE") or {}
            if supp_e.get("ownsOtherRealProperty") not in ("yes", "no"):
                errors.append("Supplement A Section E other real property question is required.")

            if route["needs_nursing_home"]:
                supp_f = supp_a.get("sectionF")
                supp_g = supp_a.get("sectionG")
                if not isinstance(supp_f, dict) or supp_f.get("transferredAssets60Months") not in ("yes", "no"):
                    errors.append("Supplement A Section F (Asset Transfers) is required for nursing home coverage.")
                if not isinstance(supp_g, dict) or supp_g.get("filedUsTaxReturnsLast4Years") not in ("yes", "no"):
                    errors.append("Supplement A Section G (Tax Returns) is required for nursing home coverage.")

    # Section J Signatures
    sec_j = form.get("sectionJ")
    if not isinstance(sec_j, dict):
        errors.append("Section J signature and consent are required.")
    else:
        if not sec_j.get("readTermsAndRights"):
            errors.append("Applicant must acknowledge the Terms, Rights and Responsibilities.")
        sigs = sec_j.get("adultSignatures")
        if not isinstance(sigs, list) or len(sigs) == 0:
            errors.append("At least one applying adult or authorized representative signature is required.")
        else:
            for idx, sig in enumerate(sigs, start=1):
                if not isinstance(sig, dict) or not _non_empty(sig.get("signatureName")) or not _non_empty(sig.get("dateSigned")):
                    errors.append(f"Signature and date are required for applying adult {idx}.")
        if route["needs_supp_a"]:
            if not sec_j.get("suppCertificationAgreed"):
                errors.append("Supplement A Section I certification must be acknowledged.")
            if not _non_empty(sec_j.get("suppApplicantSignature")) or not _non_empty(sec_j.get("suppApplicantDate")):
                errors.append("Supplement A applicant/representative signature and date are required.")
            if route["requires_spouse_sig"]:
                if not _non_empty(sec_j.get("suppSpouseSignature")) or not _non_empty(sec_j.get("suppSpouseDate")):
                    errors.append("Supplement A spouse signature and date are required.")

    return errors


def build_medicaid_summary(form: dict[str, Any]) -> dict[str, Any]:
    """Build a non-sensitive confirmation summary for Medicaid applications."""
    route = _derive_route(form)
    return {
        "schema_version": MEDICAID_SCHEMA_VERSION,
        "msp_only": route["msp_only"],
        "supplement_a_included": route["needs_supp_a"],
        "nursing_home_included": route["needs_nursing_home"],
        "applicants_count": route["applicants_count"],
    }
