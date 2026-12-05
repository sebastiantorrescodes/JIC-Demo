"""Validate the versioned SNAP demo filing contract."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, ValidationError

SNAP_SCHEMA_VERSION = "snap-v1"


class SnapForm(BaseModel):
    schema_version: Literal["snap-v1"]
    form_id: Literal["LDSS-4826", "LDSS-5166"]
    filing_stage: Literal["initial", "complete"]
    answers: dict[str, str]
    signatures: dict[str, str]


def _dated(value: str) -> bool:
    try:
        return date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False


def validate_snap_form(form: dict) -> list[str]:
    try:
        snap = SnapForm.model_validate(form)
    except ValidationError:
        return ["Choose a valid SNAP form and filing stage."]

    answers, signatures = snap.answers, snap.signatures
    errors: list[str] = []
    filed_as = answers.get("filingType")
    standard = snap.form_id == "LDSS-4826"

    def require(fields: tuple[str, ...], message: str) -> None:
        if any(not answers.get(field, "").strip() for field in fields):
            errors.append(message)

    def yes_no(fields: tuple[str, ...], message: str) -> None:
        if any(answers.get(field) not in ("Yes", "No") for field in fields):
            errors.append(message)

    def sign(name: str, label: str) -> None:
        if not signatures.get(name + "Signature", "").strip() or not _dated(signatures.get(name + "Date", "")):
            errors.append(f"Enter the {label} signature and date.")

    if filed_as not in ("Applying", "Recertifying"):
        errors.append("Choose whether you are applying or recertifying.")
    require(("name",), "Enter the applicant's legal name.")
    yes_no(("noAddress",), "Indicate whether the applicant has a permanent address.")
    if answers.get("noAddress") == "No":
        require(("street", "city", "state", "zip"), "Enter the residence address.")

    if snap.filing_stage == "initial":
        if filed_as != "Applying" or answers.get("filingMode") != "File now":
            errors.append("Initial filing is available for a new application only. Complete the recertification to continue.")
        sign("filing", "initial filing")
        return errors

    if filed_as == "Applying" and answers.get("filingMode") != "Complete application":
        errors.append("Choose to complete the application.")
    if signatures.get("certification") != "Yes":
        errors.append("Confirm the SNAP certification.")
    if standard and filed_as == "Applying":
        sign("filing", "initial filing")
    yes_no(("citizen", "helped", "alternativeNotice", "applicantDisability", "representative"),
           "Complete the applicable applicant and representative questions.")
    if answers.get("alternativeNotice") == "Yes":
        require(("noticeFormat",), "Select the alternative notice format.")
    if answers.get("helped") == "Yes":
        require(("helperName", "helperAddress" if standard else "helperPhone"), "Enter the helper's details.")

    for key, value in answers.items():
        if key.startswith("person.") and key.endswith(".dob") and (not _dated(value) or value > date.today().isoformat()):
            errors.append("Enter valid dates of birth.")
            break
    require(("person.self.dob",), "Enter the applicant's date of birth.")

    representative_only = False
    if answers.get("representative") == "Yes":
        require(("representativeName", "representativeAddress", "representativePhone"), "Enter the representative's details.")
        yes_no(("representativeApplying",), "Indicate whether the representative is applying for the household.")
        if answers.get("representativeApplying") == "Yes":
            yes_no(("representativeInstitution",), "Indicate whether the household resides in an institution.")
            if answers.get("representativeInstitution") == "No":
                yes_no(("writtenDesignation",), "Indicate whether the representative was designated in writing.")
            representative_only = answers.get("representativeInstitution") == "Yes" or (
                answers.get("representativeInstitution") == "No" and answers.get("writtenDesignation") == "Yes"
            )
        sign("representative", "authorized representative")
    if not representative_only:
        sign("applicant", "applicant or responsible adult")

    if standard:
        yes_no(
            ("otherBenefits", "veteran", "institution", "care", "incomeChanged", "potentialIncome",
             "strike", "fosterAge18", "boarder", "assets", "property", "transfer", "heat",
             "cooling", "utilities", "expensePaid", "support", "olderOrDisabled", "spenddown",
             "schoolTeen", "schoolAdult", "pregnant", "workLimit", "probationPursuit",
             "probationCourt", "disqualified", "trading", "selling", "duplicate"),
            "Complete the standard SNAP yes/no questions.",
        )
        follow_ups = {
            "veteran": ("veteranWho",),
            "care": ("careWho", "careAmount", "careFrequency"),
            "potentialIncome": ("potentialIncomeDetails",),
            "strike": ("strikeWho",),
            "boarder": ("boarderKind", "boarderName"),
            "assets": ("assetAmount", "assetType", "assetOwner"),
            "property": ("propertyDetails", "propertyOwner"),
            "heat": ("heatType",),
            "expensePaid": ("expensePaidWho",),
            "support": ("supportWho", "supportChildren", "supportAmount", "supportFrequency"),
            "olderOrDisabled": ("olderOrDisabledWho", "medicalBills"),
            "spenddown": ("spenddownWho", "spenddownAmount"),
            "schoolTeen": ("schoolTeenWho", "schoolTeenName"),
            "schoolAdult": ("schoolAdultWho", "schoolAdultName", "schoolFullTime", "schoolIncome", "schoolExpenses"),
            "pregnant": ("pregnantWho",),
            "workLimit": ("workLimitWho",),
        }
        for key in ("probationPursuit", "probationCourt", "disqualified", "trading", "selling", "duplicate"):
            follow_ups[key] = (key + "Who",)
        missing_details = any(
            not answers.get(field, "").strip()
            for parent, fields in follow_ups.items() if answers.get(parent) == "Yes"
            for field in fields
        )
        if missing_details:
            errors.append("Complete the follow-up details for the questions you answered Yes.")
        if answers.get("citizen") == "No":
            require(("noncitizen",), "Identify the noncitizen household members.")
        if answers.get("olderOrDisabled") == "Yes" and answers.get("medicalBills") == "Yes":
            require(("medicalDetails",), "Describe the medical costs.")
    else:
        yes_no(("nyResident", "care", "medicalBills", "heat", "cooling", "coolingFee", "utilities", "phoneService"),
               "Complete the simplified SNAP residency and expense questions.")
    return errors
