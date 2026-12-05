"""Mock authoritative data sources: normalization + verification.

Each source returns records in its own shape (see seed_data.RAW_RECORDS). Slate
normalizes them into one schema per scope and attaches verification metadata.
"""

from __future__ import annotations

import time

from store import db, now_iso

SIMULATED_LATENCY_S = 0.35  # per source, so the Connect animation feels real


def _title_name(raw: str) -> str:
    if "," in raw:
        last, first = [p.strip() for p in raw.split(",", 1)]
        raw = f"{first} {last}"
    return raw.title()


def normalize(scope: str, raw: dict) -> dict:
    if scope == "identity":
        return {
            "full_name": _title_name(raw["FULL_NAME"]),
            "date_of_birth": raw["DOB"],
            "ssn_last4": raw["SSN_LAST4"],
            "id_document": f"Driver's license ending {raw['DL_NUMBER'][-4:]}",
        }
    if scope == "residency":
        return {
            "street": raw["ADDR1"],
            "city": raw["CITY"],
            "state": raw["STATE"],
            "zip": raw["ZIP"],
            "resident_since": raw["ADDR_SINCE"],
        }
    if scope == "household":
        return {"size": len(raw["members"]), "members": raw["members"]}
    if scope == "employment":
        return {
            "employer": raw["employer_name"],
            "job_title": raw["job_title"],
            "status": raw["status"],
            "start_date": raw["start_date"],
        }
    if scope == "income":
        periods_per_year = {"weekly": 52, "biweekly": 26, "semimonthly": 24, "monthly": 12}
        annual = raw["gross_per_period_cents"] * periods_per_year[raw["pay_frequency"]] / 100
        return {
            "monthly_gross": round(annual / 12, 2),
            "annual_gross": round(annual, 2),
            "pay_frequency": raw["pay_frequency"],
        }
    if scope == "tax":
        return {
            "tax_year": raw["tax_year"],
            "adjusted_gross_income": raw["agi"],
            "filing_status": raw["filing_status"],
            "dependents": raw["dependents"],
        }
    return dict(raw)


def verify_scopes(user_id: str, scopes: list[str]) -> dict[str, dict]:
    """Fetch, normalize and verify the user's records for the given scopes.

    Returns {scope: {"data", "source_id", "source_name", "status", "verified_at"}}.
    Records already verified are reused (verify once, apply everywhere).
    """
    sources = {s["id"]: s for s in db.select("data_sources")}
    records = {r["scope"]: r for r in db.select("records", user_id=user_id)}
    out: dict[str, dict] = {}
    for scope in scopes:
        rec = records.get(scope)
        if not rec:
            continue
        if rec["status"] != "verified":
            time.sleep(SIMULATED_LATENCY_S)
            rec = db.update(
                "records",
                {
                    "normalized": normalize(scope, rec["raw"]),
                    "status": "verified",
                    "verified_at": now_iso(),
                },
                id=rec["id"],
            )[0]
        out[scope] = {
            "data": rec["normalized"],
            "source_id": rec["source_id"],
            "source_name": sources[rec["source_id"]]["name"],
            "status": rec["status"],
            "verified_at": rec["verified_at"],
        }
    return out
