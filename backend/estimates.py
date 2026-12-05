"""Applicant-private benefit eligibility estimates.

Computes plain-language readiness and match summaries for the signed-in citizen
using their Slate records and optional private self-check answers. Never exposed
to agency endpoints, application payloads, or consent records.
"""

from __future__ import annotations

from typing import Any

from sources import normalize
from store import db, get_estimate_answers

SHORT_SOURCE: dict[str, str] = {
    "dmv": "DMV",
    "vital": "Vital Records",
    "workforce": "Workforce",
    "payroll": "Payroll",
    "irs": "Tax Records",
}


def _money_whole(n: float | int) -> str:
    return f"${n:,.0f}"


def _money_exact(n: float | int) -> str:
    return f"${n:,.2f}"


def _source_badge(verified: bool, label: str) -> tuple[str, str]:
    if verified:
        return "verified", f"✓ Verified · {label}"
    return "connected", f"● Connected · {label}"


def _format_household(data: dict[str, Any]) -> str:
    size = int(data.get("size", 0))
    members = data.get("members") or []
    if not members:
        return f"{size} {'person' if size == 1 else 'people'}"
    parts: list[str] = []
    for m in members:
        first = str(m.get("name", "")).split(" ")[0]
        if m.get("relationship") == "Self":
            parts.append(first)
        else:
            parts.append(f"{first} {m.get('age')}")
    noun = "person" if size == 1 else "people"
    return f"{size} {noun} ({', '.join(parts)})"


def build_estimates(user_id: str) -> dict[str, Any]:
    rows = {r["scope"]: r for r in db.select("records", user_id=user_id)}
    agencies = {a["id"]: a for a in db.select("agencies")}
    answers = get_estimate_answers(user_id)

    norm: dict[str, dict[str, Any]] = {}
    verified: dict[str, bool] = {}
    src_short: dict[str, str] = {}

    for scope, r in rows.items():
        # Normalize in-memory without mutating unverified records in storage.
        norm[scope] = r["normalized"] or normalize(scope, r["raw"])
        verified[scope] = r["status"] == "verified"
        src_short[scope] = SHORT_SOURCE.get(r["source_id"], r["source_id"].upper())

    ident = norm.get("identity", {})
    res = norm.get("residency", {})
    hh = norm.get("household", {})
    emp = norm.get("employment", {})
    inc = norm.get("income", {})
    tax = norm.get("tax", {})
    inc_raw = rows.get("income", {}).get("raw", {})

    full_name = ident.get("full_name", "Applicant")
    city_state = f"{res.get('city', '')}, {res.get('state', '')}".strip(", ")
    full_addr = f"{res.get('street', '')}, {city_state} {res.get('zip', '')}".strip(", ")
    hh_size = int(hh.get("size", 1))
    hh_text = _format_household(hh)

    monthly_gross = float(inc.get("monthly_gross", 0))
    pay_freq = str(inc.get("pay_frequency", "monthly"))
    per_period = (
        float(inc_raw["gross_per_period_cents"]) / 100
        if "gross_per_period_cents" in inc_raw
        else None
    )
    pay_context = (
        f"{_money_exact(monthly_gross)}/mo from {_money_exact(per_period)} {pay_freq} pay"
        if per_period is not None
        else f"{_money_exact(monthly_gross)}/mo ({pay_freq})"
    )

    employer = emp.get("employer", "Employer on file")
    emp_status = emp.get("status", "Employed")
    job_title = emp.get("job_title", "")

    tax_year = tax.get("tax_year", "")
    tax_agi = float(tax.get("adjusted_gross_income", 0))
    filing_status = tax.get("filing_status", "")
    dependents = tax.get("dependents", 0)

    id_res_verified = verified.get("identity", False) and verified.get("residency", False)
    id_res_kind, id_res_badge = _source_badge(id_res_verified, src_short.get("identity", "DMV"))
    hh_kind, hh_badge = _source_badge(verified.get("household", False), src_short.get("household", "Vital Records"))
    emp_kind, emp_badge = _source_badge(verified.get("employment", False), src_short.get("employment", "Workforce"))
    inc_kind, inc_badge = _source_badge(verified.get("income", False), src_short.get("income", "Payroll"))
    tax_kind, tax_badge = _source_badge(verified.get("tax", False), src_short.get("tax", "Tax Records"))

    # --- 1. Medicaid (lead with the ready option) ---
    med_agency = agencies["medicaid"]
    medicaid = {
        "id": "medicaid",
        "name": med_agency["program"],
        "purpose": "Free or low-cost health coverage",
        "agency_name": med_agency["name"],
        "status_label": "Likely eligible · Ready to apply",
        "status_tone": "green",
        "ready_count": 4,
        "total_count": 4,
        "ready_label": "4 of 4 core records ready",
        "summary": f"ID, residency, household of {hh_size}, and income look good.",
        "footer_note": f"Final eligibility is decided by {med_agency['name']} when you apply.",
        "factors": [
            {
                "id": "med_id",
                "icon": "id",
                "label": "Identity & state residency",
                "detail": f"{full_name} · {city_state}",
                "kind": id_res_kind,
                "badge_label": id_res_badge,
                "question_key": None,
            },
            {
                "id": "med_hh",
                "icon": "users",
                "label": "Household size",
                "detail": hh_text,
                "kind": hh_kind,
                "badge_label": hh_badge,
                "question_key": None,
            },
            {
                "id": "med_inc",
                "icon": "dollar",
                "label": "Monthly income",
                "detail": f"~{_money_whole(monthly_gross)}/mo ({pay_context})",
                "kind": inc_kind,
                "badge_label": inc_badge,
                "question_key": None,
            },
            {
                "id": "med_tax",
                "icon": "file",
                "label": "Annual tax return",
                "detail": f"{tax_year} AGI {_money_whole(tax_agi)} · {filing_status}, {dependents} dependents",
                "kind": tax_kind,
                "badge_label": tax_badge,
                "question_key": None,
            },
            {
                "id": "med_agency",
                "icon": "shield",
                "label": "Other insurance & coverage category",
                "detail": "State confirms adult and children's coverage rules when you apply",
                "kind": "agency",
                "badge_label": "Asked on application",
                "question_key": None,
            },
        ],
    }

    # --- 2. SNAP Food Assistance ---
    snap_agency = agencies["snap"]
    shared_meals = answers.get("shared_meals")
    snap_ready = 4 + (1 if shared_meals in ("yes", "no") else 0)
    if shared_meals is None:
        snap_status = "May qualify · 1 question left"
        snap_tone = "amber"
        snap_summary = "Confirm who shares meals in your home."
        meals_factor = {
            "id": "snap_meals",
            "icon": "home",
            "label": "Shared meals in your home",
            "detail": f"Do all {hh_size} household members buy and prepare food together?",
            "kind": "question",
            "badge_label": "Answer now →",
            "question_key": "shared_meals",
        }
    elif shared_meals == "yes":
        snap_status = "Likely eligible · Ready to apply"
        snap_tone = "green"
        snap_summary = f"Household of {hh_size}, {emp_status.lower()} work, and income look good."
        meals_factor = {
            "id": "snap_meals",
            "icon": "home",
            "label": "Shared meals in your home",
            "detail": f"All {hh_size} household members buy and prepare food together",
            "kind": "self_reported",
            "badge_label": "You told us",
            "question_key": "shared_meals",
        }
    else:
        snap_status = "May qualify · Check household size"
        snap_tone = "amber"
        snap_summary = "SNAP counts only members who buy and prepare meals together."
        meals_factor = {
            "id": "snap_meals",
            "icon": "home",
            "label": "Shared meals in your home",
            "detail": "Some household members buy and prepare food separately",
            "kind": "self_reported",
            "badge_label": "You told us",
            "question_key": "shared_meals",
        }

    snap = {
        "id": "snap",
        "name": snap_agency["program"],
        "purpose": "Monthly grocery support",
        "agency_name": snap_agency["name"],
        "status_label": snap_status,
        "status_tone": snap_tone,
        "ready_count": snap_ready,
        "total_count": 5,
        "ready_label": f"{snap_ready} of 5 items ready",
        "summary": snap_summary,
        "footer_note": f"Final eligibility is decided by {snap_agency['name']} when you apply.",
        "factors": [
            {
                "id": "snap_id",
                "icon": "id",
                "label": "Identity & state residency",
                "detail": f"{full_name} · {city_state}",
                "kind": id_res_kind,
                "badge_label": id_res_badge,
                "question_key": None,
            },
            {
                "id": "snap_hh",
                "icon": "users",
                "label": "Household size",
                "detail": hh_text,
                "kind": hh_kind,
                "badge_label": hh_badge,
                "question_key": None,
            },
            {
                "id": "snap_emp",
                "icon": "briefcase",
                "label": "Work status",
                "detail": f"{emp_status} {job_title} at {employer}".strip(),
                "kind": emp_kind,
                "badge_label": emp_badge,
                "question_key": None,
            },
            {
                "id": "snap_inc",
                "icon": "dollar",
                "label": "Monthly income",
                "detail": f"~{_money_whole(monthly_gross)}/mo from {employer} ({pay_context})",
                "kind": inc_kind,
                "badge_label": inc_badge,
                "question_key": None,
            },
            meals_factor,
            {
                "id": "snap_agency",
                "icon": "file",
                "label": "Rent, utilities, savings & citizenship",
                "detail": "Reviewed by the agency when you submit your application",
                "kind": "agency",
                "badge_label": "Asked on application",
                "question_key": None,
            },
        ],
    }

    # --- 3. Housing Assistance ---
    housing_agency = agencies["housing"]
    rent = answers.get("monthly_rent")
    util = answers.get("utilities_separate")
    housing_answered = (1 if rent is not None else 0) + (1 if util in ("yes", "included") else 0)
    housing_remaining = 2 - housing_answered
    housing_ready = 4 + housing_answered

    if housing_remaining == 2:
        housing_status = "May qualify · 2 details needed"
        housing_tone = "amber"
        housing_summary = "Add your current rent and utility costs."
    elif housing_remaining == 1:
        housing_status = "May qualify · 1 detail needed"
        housing_tone = "amber"
        housing_summary = (
            "Add your current monthly rent."
            if rent is None
            else "Confirm whether you pay separately for utilities."
        )
    else:
        if monthly_gross > 0 and float(rent) > 0.30 * monthly_gross:
            housing_status = "May qualify · Ready to apply"
            housing_tone = "green"
            housing_summary = "Income and housing costs fit guidelines. Local waitlist applies."
        else:
            housing_status = "May qualify · Check rent share"
            housing_tone = "amber"
            housing_summary = "Current rent is near or below 30% of income; agency rules decide."

    rent_factor = (
        {
            "id": "housing_rent",
            "icon": "home",
            "label": "Current monthly rent",
            "detail": "How much does your household currently pay in monthly rent?",
            "kind": "question",
            "badge_label": "Answer now →",
            "question_key": "monthly_rent",
        }
        if rent is None
        else {
            "id": "housing_rent",
            "icon": "home",
            "label": "Current monthly rent",
            "detail": f"{_money_whole(float(rent))}/mo current rent",
            "kind": "self_reported",
            "badge_label": "You told us",
            "question_key": "monthly_rent",
        }
    )

    util_factor = (
        {
            "id": "housing_util",
            "icon": "activity",
            "label": "Heating & utility costs",
            "detail": "Do you pay separately for heat or electricity?",
            "kind": "question",
            "badge_label": "Answer now →",
            "question_key": "utilities_separate",
        }
        if util not in ("yes", "included")
        else {
            "id": "housing_util",
            "icon": "activity",
            "label": "Heating & utility costs",
            "detail": (
                "Paid separately from monthly rent"
                if util == "yes"
                else "Included in monthly rent"
            ),
            "kind": "self_reported",
            "badge_label": "You told us",
            "question_key": "utilities_separate",
        }
    )

    housing = {
        "id": "housing",
        "name": housing_agency["program"],
        "purpose": "Help with rent and utilities",
        "agency_name": housing_agency["name"],
        "status_label": housing_status,
        "status_tone": housing_tone,
        "ready_count": housing_ready,
        "total_count": 6,
        "ready_label": f"{housing_ready} of 6 items ready",
        "summary": housing_summary,
        "footer_note": f"Final eligibility and waitlist placement are decided by {housing_agency['name']}.",
        "factors": [
            {
                "id": "housing_id",
                "icon": "id",
                "label": "Identity & current address",
                "detail": full_addr,
                "kind": id_res_kind,
                "badge_label": id_res_badge,
                "question_key": None,
            },
            {
                "id": "housing_hh",
                "icon": "users",
                "label": "Household size",
                "detail": hh_text,
                "kind": hh_kind,
                "badge_label": hh_badge,
                "question_key": None,
            },
            {
                "id": "housing_inc",
                "icon": "dollar",
                "label": "Monthly income",
                "detail": f"~{_money_whole(monthly_gross)}/mo ({pay_context})",
                "kind": inc_kind,
                "badge_label": inc_badge,
                "question_key": None,
            },
            {
                "id": "housing_tax",
                "icon": "file",
                "label": "Annual tax return",
                "detail": f"{tax_year} AGI {_money_whole(tax_agi)} · {filing_status}",
                "kind": tax_kind,
                "badge_label": tax_badge,
                "question_key": None,
            },
            rent_factor,
            util_factor,
            {
                "id": "housing_agency",
                "icon": "building",
                "label": "Waitlist & unit availability",
                "detail": "Reviewed by Columbia HFA after you apply (typical review: 60–90 days)",
                "kind": "agency",
                "badge_label": "Asked on application",
                "question_key": None,
            },
        ],
    }

    return {
        "answers": answers,
        "programs": [medicaid, snap, housing],
    }
