"""
User (member) schemas.
All public-facing Pydantic v2 models for request/response.
"""

import re
from datetime import datetime
from pydantic import BaseModel, EmailStr, field_validator


# ── Registration (public) ─────────────────────────────────────────────────────

class UserRegister(BaseModel):
    first_name: str
    last_name: str | None = None
    email: EmailStr
    mobile: str | None = None
    state: str | None = None
    city: str | None = None
    address: str | None = None
    password: str
    confirm_password: str

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        if v and not re.match(r"^\d{10}$", v):
            raise ValueError("Mobile number must be exactly 10 digits")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v: str, info) -> str:
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v


# ── Admin creates a member (skips confirm_password, sets initial password) ────

class AdminCreateUser(BaseModel):
    first_name: str
    last_name: str | None = None
    email: EmailStr
    mobile: str | None = None
    state: str | None = None
    city: str | None = None
    address: str | None = None
    password: str

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        if v and not re.match(r"^\d{10}$", v):
            raise ValueError("Mobile number must be exactly 10 digits")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


# ── Profile update ────────────────────────────────────────────────────────────

class UserUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    mobile: str | None = None
    state: str | None = None
    city: str | None = None
    address: str | None = None

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        if v and not re.match(r"^\d{10}$", v):
            raise ValueError("Mobile number must be exactly 10 digits")
        return v


# ── Admin updates a member (can also change active status) ───────────────────

class AdminUpdateUser(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    mobile: str | None = None
    state: str | None = None
    city: str | None = None
    address: str | None = None
    is_active: bool | None = None

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        if v and not re.match(r"^\d{10}$", v):
            raise ValueError("Mobile number must be exactly 10 digits")
        return v


# ── Password change ───────────────────────────────────────────────────────────

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_new_password: str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    @field_validator("confirm_new_password")
    @classmethod
    def passwords_match(cls, v: str, info) -> str:
        if "new_password" in info.data and v != info.data["new_password"]:
            raise ValueError("New passwords do not match")
        return v


# ── Admin resets a member password ───────────────────────────────────────────

class AdminResetPassword(BaseModel):
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


# ── Response schemas ──────────────────────────────────────────────────────────

class UserOut(BaseModel):
    id: int
    first_name: str
    last_name: str | None
    email: str
    mobile: str | None
    state: str | None
    city: str | None
    address: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserDetailOut(UserOut):
    """Extended user response including booking summary — used in admin views."""
    total_bookings: int = 0
    active_bookings: int = 0

    model_config = {"from_attributes": True}
