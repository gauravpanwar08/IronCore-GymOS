"""
Auth request/response schemas.
"""

from typing import Literal
from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: Literal["user", "admin"]
    user_id: int
    full_name: str


class RefreshRequest(BaseModel):
    refresh_token: str
