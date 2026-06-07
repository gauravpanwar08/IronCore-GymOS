"""
AdminService: admin self-management + full member CRUD.

New operations vs original:
  - create_member      → admin creates a member (POST /admin/users)
  - update_member      → admin edits member profile (PUT /admin/users/{id})
  - delete_member      → hard delete member (DELETE /admin/users/{id})
  - reset_member_password → admin resets member password
  - get_member_detail  → user + booking summary counts
"""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import hash_password, verify_password
from app.models.models import Admin, Booking, PaymentTypeEnum, User
from app.schemas.admin import AdminChangePassword, AdminOut, AdminUpdate
from app.schemas.common import PaginatedResponse
from app.schemas.user import (
    AdminCreateUser,
    AdminResetPassword,
    AdminUpdateUser,
    UserDetailOut,
    UserOut,
)


class AdminService:

    # ── Admin self-management ─────────────────────────────────────────────────

    @staticmethod
    async def get_profile(admin: Admin) -> AdminOut:
        return AdminOut.model_validate(admin)

    @staticmethod
    async def update_profile(admin: Admin, data: AdminUpdate, db: AsyncSession) -> AdminOut:
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(admin, field, value)
        await db.flush()
        await db.refresh(admin)
        return AdminOut.model_validate(admin)

    @staticmethod
    async def change_password(admin: Admin, data: AdminChangePassword, db: AsyncSession) -> None:
        if data.new_password != data.confirm_new_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New passwords do not match",
            )
        if not verify_password(data.current_password, admin.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )
        admin.hashed_password = hash_password(data.new_password)
        await db.flush()

    # ── Member listing ────────────────────────────────────────────────────────

    @staticmethod
    async def list_users(
        db: AsyncSession,
        search: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[UserOut]:
        query = select(User)
        if search:
            pattern = f"%{search}%"
            query = query.where(
                User.first_name.ilike(pattern)
                | User.last_name.ilike(pattern)
                | User.email.ilike(pattern)
                | User.mobile.ilike(pattern)
            )

        count_result = await db.execute(
            select(func.count()).select_from(query.subquery())
        )
        total = count_result.scalar_one()

        query = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        result = await db.execute(query)
        users = result.scalars().all()

        return PaginatedResponse(
            total=total,
            page=page,
            page_size=page_size,
            data=[UserOut.model_validate(u) for u in users],
        )

    # ── Member detail with booking summary ────────────────────────────────────

    @staticmethod
    async def get_user(user_id: int, db: AsyncSession) -> UserDetailOut:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

        total_bookings = (
            await db.execute(
                select(func.count(Booking.id)).where(Booking.user_id == user_id)
            )
        ).scalar_one()

        active_bookings = (
            await db.execute(
                select(func.count(Booking.id)).where(
                    Booking.user_id == user_id,
                    Booking.payment_status == PaymentTypeEnum.FULL,
                )
            )
        ).scalar_one()

        out = UserDetailOut.model_validate(user)
        out.total_bookings = total_bookings
        out.active_bookings = active_bookings
        return out

    # ── Create member (admin) ─────────────────────────────────────────────────

    @staticmethod
    async def create_member(data: AdminCreateUser, db: AsyncSession) -> UserOut:
        # Duplicate email
        dup = await db.execute(select(User).where(User.email == data.email))
        if dup.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email is already registered",
            )
        # Duplicate mobile
        if data.mobile:
            dup_m = await db.execute(select(User).where(User.mobile == data.mobile))
            if dup_m.scalar_one_or_none():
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

    # ── Update member (admin) ─────────────────────────────────────────────────

    @staticmethod
    async def update_member(user_id: int, data: AdminUpdateUser, db: AsyncSession) -> UserOut:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

        # Mobile uniqueness check
        if data.mobile and data.mobile != user.mobile:
            dup = await db.execute(
                select(User).where(User.mobile == data.mobile, User.id != user_id)
            )
            if dup.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Mobile number is already in use",
                )

        for field, value in data.model_dump(exclude_none=True).items():
            setattr(user, field, value)

        await db.flush()
        await db.refresh(user)
        return UserOut.model_validate(user)

    # ── Toggle active status ──────────────────────────────────────────────────

    @staticmethod
    async def toggle_user_status(user_id: int, db: AsyncSession) -> UserOut:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
        user.is_active = not user.is_active
        await db.flush()
        await db.refresh(user)
        return UserOut.model_validate(user)

    # ── Reset member password (admin) ─────────────────────────────────────────

    @staticmethod
    async def reset_member_password(
        user_id: int, data: AdminResetPassword, db: AsyncSession
    ) -> None:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
        user.hashed_password = hash_password(data.new_password)
        await db.flush()

    # ── Delete member (admin) ─────────────────────────────────────────────────

    @staticmethod
    async def delete_member(user_id: int, db: AsyncSession) -> None:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
        await db.delete(user)
        await db.flush()
