"""Simulated citizen authentication (demo only) with signed session JWTs."""

from __future__ import annotations

import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Header, HTTPException

from store import db

# TWILL_JWT_SECRET is the pre-rename variable name, still accepted so older .env files keep working.
JWT_SECRET = (
    os.getenv("SLATE_JWT_SECRET")
    or os.getenv("TWILL_JWT_SECRET")
    or "dev-only-slate-session-secret-change-me-in-prod"
)
SESSION_HOURS = 12


def issue_session(user_id: str) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS)
    return jwt.encode({"sub": user_id, "exp": exp}, JWT_SECRET, algorithm="HS256")


def public_user(user: dict) -> dict:
    return {k: user[k] for k in ("id", "email", "full_name", "phone", "created_at")}


def login(email: str, password: str) -> dict:
    user = db.get("users", email=email.strip().lower())
    if not user or not secrets.compare_digest(user["password"], password):
        raise HTTPException(401, "Invalid email or password")
    return user


def bearer(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Missing bearer token")
    return authorization.split(" ", 1)[1].strip()


def current_user(authorization: str | None = Header(default=None)) -> dict:
    token = bearer(authorization)
    try:
        claims = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Session expired - please sign in again")
    user = db.get("users", id=claims["sub"])
    if not user:
        raise HTTPException(401, "Unknown user")
    return user


def new_token(prefix: str) -> str:
    return f"{prefix}-{secrets.token_urlsafe(24)}"
