"""
AuthService: login logic for Users and Admins.

Both login methods now return user_id and full_name inside TokenResponse
so the frontend can bootstrap without an extra /me round-trip.
"""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.models.models import Admin, User
from app.schemas.auth import LoginRequest, TokenResponse


class AuthService:

    # ── Member login ──────────────────────────────────────────────────────────

    @staticmethod
    async def login_user(data: LoginRequest, db: AsyncSession) -> TokenResponse:
        result = await db.execute(select(User).where(User.email == data.email))
        user = result.scalar_one_or_none()

        if not user or not verify_password(data.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been disabled. Please contact support.",
            )

        full_name = f"{user.first_name} {user.last_name or ''}".strip()

        return TokenResponse(
            access_token=create_access_token(user.id, "user"),
            refresh_token=create_refresh_token(user.id, "user"),
            role="user",
            user_id=user.id,
            full_name=full_name,
        )

    # ── Admin login ───────────────────────────────────────────────────────────

    @staticmethod
    async def login_admin(data: LoginRequest, db: AsyncSession) -> TokenResponse:
        result = await db.execute(select(Admin).where(Admin.email == data.email))
        admin = result.scalar_one_or_none()

        if not admin or not verify_password(data.password, admin.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )
        if not admin.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin account is disabled",
            )

        return TokenResponse(
            access_token=create_access_token(admin.id, "admin"),
            refresh_token=create_refresh_token(admin.id, "admin"),
            role="admin",
            user_id=admin.id,
            full_name=admin.name,
        )

    # ── Token refresh ─────────────────────────────────────────────────────────

    @staticmethod
    async def refresh(refresh_token: str, db: AsyncSession) -> TokenResponse:
        from jwt.exceptions import InvalidTokenError

        try:
            token_data = decode_token(refresh_token)
        except InvalidTokenError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token",
            )

        role = token_data.role
        subject_id = int(token_data.sub)

        if role == "admin":
            result = await db.execute(select(Admin).where(Admin.id == subject_id))
            entity = result.scalar_one_or_none()
            full_name = entity.name if entity else ""
        else:
            result = await db.execute(select(User).where(User.id == subject_id))
            entity = result.scalar_one_or_none()
            full_name = (
                f"{entity.first_name} {entity.last_name or ''}".strip()
                if entity else ""
            )

        if not entity or not entity.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account not found or disabled",
            )

        return TokenResponse(
            access_token=create_access_token(subject_id, role),
            refresh_token=create_refresh_token(subject_id, role),
            role=role,
            user_id=subject_id,
            full_name=full_name,
        )
