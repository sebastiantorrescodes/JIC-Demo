"""Demo helpers (not part of the real product)."""

from fastapi import APIRouter

import store
from seed_data import DEMO_EMAIL, DEMO_PASSWORD

router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.get("/info")
def info():
    return {
        "storage": store.db.backend,
        "demo_email": DEMO_EMAIL,
        "demo_password": DEMO_PASSWORD,
    }


@router.post("/reset")
def reset():
    store.seed(reset=True)
    return {"ok": True}
