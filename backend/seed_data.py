"""Fictional seed data for the Slate demo. Nothing here is real."""

DEMO_USER_ID = "8f1c2a4e-5b6d-4c3e-9a1f-2b3c4d5e6f70"
DEMO_EMAIL = "maria@example.com"
DEMO_PASSWORD = "slate-demo"

# Data categories ("scopes") an agency can request.
SCOPES = {
    "identity": {
        "label": "Identity",
        "description": "Legal name, date of birth, SSN (last 4)",
        "icon": "id",
    },
    "residency": {
        "label": "Residency",
        "description": "Current home address and length of residence",
        "icon": "home",
    },
    "household": {
        "label": "Household",
        "description": "Household size and members",
        "icon": "users",
    },
    "employment": {
        "label": "Employment",
        "description": "Employer, job title, employment status",
        "icon": "briefcase",
    },
    "income": {
        "label": "Income",
        "description": "Monthly and annual gross income",
        "icon": "dollar",
    },
    "tax": {
        "label": "Tax records",
        "description": "Most recent tax year AGI and filing status",
        "icon": "file",
    },
}

DATA_SOURCES = [
    {
        "id": "dmv",
        "name": "Columbia Dept. of Motor Vehicles",
        "kind": "State agency",
        "provides": ["identity", "residency"],
        "description": "Driver's license and state ID records",
    },
    {
        "id": "vital",
        "name": "Columbia Vital Records Office",
        "kind": "State agency",
        "provides": ["household"],
        "description": "Birth and household composition records",
    },
    {
        "id": "workforce",
        "name": "Columbia Workforce Commission",
        "kind": "State agency",
        "provides": ["employment"],
        "description": "Quarterly employer wage reports",
    },
    {
        "id": "payroll",
        "name": "PayGrid Payroll Network",
        "kind": "Payroll provider",
        "provides": ["income"],
        "description": "Employer payroll records",
    },
    {
        "id": "irs",
        "name": "Federal Tax Records (simulated)",
        "kind": "Federal agency",
        "provides": ["tax"],
        "description": "Tax transcript summary",
    },
]

AGENCIES = [
    {
        "id": "snap",
        "name": "Columbia Dept. of Human Services",
        "program": "SNAP Food Assistance",
        "short": "SNAP",
        "description": "Monthly benefits to help households buy groceries.",
        "requested_scopes": ["identity", "residency", "household", "employment", "income"],
        "required_scopes": ["identity"],
        "reasons": {
            "identity": "Confirm you are who you say you are",
            "residency": "Confirm you live in Columbia",
            "household": "Benefit amount depends on household size",
            "employment": "Work requirements for some adults",
            "income": "Eligibility is based on gross monthly income",
        },
    },
    {
        "id": "medicaid",
        "name": "Columbia Health Care Authority",
        "program": "Medicaid",
        "short": "Medicaid",
        "description": "Free or low-cost health coverage.",
        "requested_scopes": ["identity", "residency", "household", "income", "tax"],
        "required_scopes": ["identity"],
        "reasons": {
            "identity": "Confirm you are who you say you are",
            "residency": "Coverage is limited to Columbia residents",
            "household": "Income limits depend on household size",
            "income": "Eligibility is based on current income",
            "tax": "Annual income is verified against tax records",
        },
    },
    {
        "id": "housing",
        "name": "Columbia Housing Finance Agency",
        "program": "Housing Assistance",
        "short": "Housing",
        "description": "Rental assistance for low-income households.",
        "requested_scopes": ["identity", "residency", "household", "income", "tax"],
        "required_scopes": ["identity", "income"],
        "reasons": {
            "identity": "Confirm you are who you say you are",
            "residency": "Confirm your current address",
            "household": "Unit size depends on household size",
            "income": "Rent share is calculated from income",
            "tax": "Annual income is verified against tax records",
        },
    },
]

USERS = [
    {
        "id": DEMO_USER_ID,
        "email": DEMO_EMAIL,
        "password": DEMO_PASSWORD,  # fictional demo account only
        "full_name": "Maria Alvarez",
        "phone": "(555) 014-4821",
    }
]

# Raw records as each mock source would return them (different shapes on purpose;
# sources.py normalizes them).
RAW_RECORDS = [
    {
        "source_id": "dmv",
        "scope": "identity",
        "payload": {
            "FULL_NAME": "ALVAREZ, MARIA ELENA",
            "DOB": "1989-03-14",
            "SSN_LAST4": "4821",
            "DL_NUMBER": "C7741-2290",
        },
    },
    {
        "source_id": "dmv",
        "scope": "residency",
        "payload": {
            "ADDR1": "1420 Juniper Ave Apt 3B",
            "CITY": "Lakeview",
            "STATE": "CO",
            "ZIP": "80999",
            "ADDR_SINCE": "2021-08-01",
        },
    },
    {
        "source_id": "vital",
        "scope": "household",
        "payload": {
            "members": [
                {"name": "Maria Alvarez", "relationship": "Self", "age": 37},
                {"name": "Sofia Alvarez", "relationship": "Daughter", "age": 9},
                {"name": "Mateo Alvarez", "relationship": "Son", "age": 6},
            ]
        },
    },
    {
        "source_id": "workforce",
        "scope": "employment",
        "payload": {
            "employer_name": "Riverbend Grocery Co.",
            "job_title": "Cashier",
            "status": "Part-time",
            "start_date": "2023-02-06",
        },
    },
    {
        "source_id": "payroll",
        "scope": "income",
        "payload": {
            "pay_frequency": "biweekly",
            "gross_per_period_cents": 99231,
            "periods_ytd": 22,
        },
    },
    {
        "source_id": "irs",
        "scope": "tax",
        "payload": {
            "tax_year": 2025,
            "agi": 25418,
            "filing_status": "Head of household",
            "dependents": 2,
        },
    },
]
