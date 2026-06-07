"""
UserService handles all member-facing business logic:
  - Registration
  - Profile retrieval & update
  - Password change
"""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import hash_password, verify_password
from app.models.models import User
from app.schemas.user import ChangePasswordRequest, UserOut, UserRegister, UserUpdate


class UserService:

    # ── Registration ──────────────────────────────────────────────────────────

    @staticmethod
    async def register(data: UserRegister, db: AsyncSession) -> UserOut:
        # Duplicate email check
        result = await db.execute(select(User).where(User.email == data.email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email is already registered",
            )

        # Duplicate mobile check
        if data.mobile:
            result = await db.execute(select(User).where(User.mobile == data.mobile))
            if result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Mobile number is already registered",
                )

        user = User(
            first_name=data.first_name,
            last_name=data.last_name,
            email=data.email,
            mobile=data.mobile,
            state=data.state,
            city=data.city,
            address=data.address,
            hashed_password=hash_password(data.password),
        )
        db.add(user)
        await db.flush()
        await db.refresh(user)
        return UserOut.model_validate(user)

    # ── Get profile ───────────────────────────────────────────────────────────

    @staticmethod
    async def get_profile(user: User) -> UserOut:
        return UserOut.model_validate(user)

    # ── Update profile ────────────────────────────────────────────────────────

    @staticmethod
    async def update_profile(
        user: User, data: UserUpdate, db: AsyncSession
    ) -> UserOut:
        if data.mobile and data.mobile != user.mobile:
            result = await db.execute(
                select(User).where(User.mobile == data.mobile, User.id != user.id)
            )
            if result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Mobile number is already in use",
                )

        for field, value in data.model_dump(exclude_none=True).items():
            setattr(user, field, value)

        await db.flush()
        await db.refresh(user)
        return UserOut.model_validate(user)

    # ── Change password ───────────────────────────────────────────────────────

    @staticmethod
    async def change_password(
        user: User, data: ChangePasswordRequest, db: AsyncSession
    ) -> None:
        if not verify_password(data.current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )
        user.hashed_password = hash_password(data.new_password)
        await db.flush()
