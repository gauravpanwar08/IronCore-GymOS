"""
Authentication utilities:
  - Password hashing  → pwdlib (modern replacement for abandoned passlib)
  - JWT tokens        → PyJWT  (replaces python-jose which has known CVEs)
"""

from datetime import datetime, timedelta, timezone
from typing import Literal

import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash
from pwdlib.hashers.bcrypt import BcryptHasher
from pydantic import BaseModel

from app.config.settings import settings

# pwdlib password hasher with bcrypt backend
_pwd_hash = PasswordHash((BcryptHasher(),))


# ── Password helpers ──────────────────────────────────────────────────────────

def hash_password(plain: str) -> str:
    return _pwd_hash.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return _pwd_hash.verify(plain, hashed)


# ── Token payload schema ──────────────────────────────────────────────────────

class TokenData(BaseModel):
    sub: str
    role: Literal["user", "admin"]
    exp: datetime | None = None


# ── Token creation ────────────────────────────────────────────────────────────

def create_access_token(subject: int, role: Literal["user", "admin"]) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )
    payload = {"sub": str(subject), "role": role, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_refresh_token(subject: int, role: Literal["user", "admin"]) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        days=settings.refresh_token_expire_days
    )
    payload = {"sub": str(subject), "role": role, "exp": expire, "type": "refresh"}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


# ── Token verification ────────────────────────────────────────────────────────

def decode_token(token: str) -> TokenData:
    """Raises jwt.InvalidTokenError if token is invalid or expired."""
    payload = jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )
    return TokenData(
        sub=payload["sub"],
        role=payload["role"],
        exp=payload.get("exp"),
    )
