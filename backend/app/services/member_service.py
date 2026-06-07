"""
MemberService: all member-portal business logic.

Responsibilities:
  - Member dashboard stats
  - Browse packages (public catalog)
  - My bookings list (with computed fields)
  - Single booking detail (ownership enforced here, not in route)
  - Create booking
  - Profile get/update/change-password
"""

from fastapi import HTTPException, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth.jwt import hash_password, verify_password
from app.models.models import Booking, Package, Payment, PaymentTypeEnum, User
from app.schemas.booking import BookingCreate, BookingDetail, BookingOut
from app.schemas.common import PaginatedResponse
from app.schemas.member import MemberBookingCard, MemberDashboardStats, PackageCard
from app.schemas.user import ChangePasswordRequest, UserOut, UserUpdate


class MemberService:

    # ── Dashboard stats ───────────────────────────────────────────────────────

    @staticmethod
    async def get_dashboard(user: User, db: AsyncSession) -> MemberDashboardStats:
        uid = user.id

        total = (
            await db.execute(select(func.count(Booking.id)).where(Booking.user_id == uid))
        ).scalar_one()

        active = (
            await db.execute(
                select(func.count(Booking.id)).where(
                    Booking.user_id == uid,
                    Booking.payment_status == PaymentTypeEnum.FULL,
                )
            )
        ).scalar_one()

        pending = (
            await db.execute(
                select(func.count(Booking.id)).where(
                    Booking.user_id == uid,
                    Booking.payment_status.is_(None),
                )
            )
        ).scalar_one()

        partial = (
            await db.execute(
                select(func.count(Booking.id)).where(
                    Booking.user_id == uid,
                    Booking.payment_status == PaymentTypeEnum.PARTIAL,
                )
            )
        ).scalar_one()

        # Sum all payments the member has made
        spent_result = await db.execute(
            select(func.coalesce(func.sum(Payment.amount), 0.0))
            .join(Booking, Booking.id == Payment.booking_id)
            .where(Booking.user_id == uid)
        )
        total_spent = float(spent_result.scalar_one())

        return MemberDashboardStats(
            total_bookings=total,
            active_bookings=active,
            pending_bookings=pending,
            partial_bookings=partial,
            total_spent=total_spent,
        )

    # ── Browse packages ───────────────────────────────────────────────────────

    @staticmethod
    async def browse_packages(
        db: AsyncSession,
        category_id: int | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> PaginatedResponse[PackageCard]:
        query = (
            select(Package)
            .options(
                selectinload(Package.category),
                selectinload(Package.package_type),
            )
            .where(Package.is_active == True)
        )
        if category_id:
            query = query.where(Package.category_id == category_id)

        total = (
            await db.execute(select(func.count()).select_from(query.subquery()))
        ).scalar_one()

        result = await db.execute(
            query.order_by(Package.price.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        packages = result.scalars().all()

        cards = [
            PackageCard(
                id=p.id,
                title=p.title,
                category_name=p.category.name,
                package_type_name=p.package_type.name,
                duration=p.duration,
                price=p.price,
                description=p.description,
                photo_url=p.photo_url,
                is_active=p.is_active,
            )
            for p in packages
        ]

        return PaginatedResponse(total=total, page=page, page_size=page_size, data=cards)

    # ── My bookings ───────────────────────────────────────────────────────────

    @staticmethod
    async def my_bookings(
        user: User,
        db: AsyncSession,
        page: int = 1,
        page_size: int = 10,
    ) -> PaginatedResponse[MemberBookingCard]:
        query = (
            select(Booking)
            .options(
                selectinload(Booking.package).selectinload(Package.category),
                selectinload(Booking.package).selectinload(Package.package_type),
                selectinload(Booking.payments),
            )
            .where(Booking.user_id == user.id)
        )

        total = (
            await db.execute(select(func.count()).select_from(query.subquery()))
        ).scalar_one()

        result = await db.execute(
            query.order_by(Booking.booking_date.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        bookings = result.scalars().all()

        cards = []
        for b in bookings:
            total_paid = sum(p.amount for p in b.payments)
            cards.append(
                MemberBookingCard(
                    id=b.id,
                    package_title=b.package.title,
                    category_name=b.package.category.name,
                    duration=b.package.duration,
                    price=b.package.price,
                    total_paid=total_paid,
                    balance_due=max(0.0, b.package.price - total_paid),
                    payment_status=b.payment_status,
                    booking_date=b.booking_date,
                )
            )

        return PaginatedResponse(total=total, page=page, page_size=page_size, data=cards)

    # ── Booking detail (member-owned) ─────────────────────────────────────────

    @staticmethod
    async def booking_detail(booking_id: int, user: User, db: AsyncSession) -> BookingDetail:
        result = await db.execute(
            select(Booking)
            .options(
                selectinload(Booking.user),
                selectinload(Booking.package).selectinload(Package.category),
                selectinload(Booking.package).selectinload(Package.package_type),
                selectinload(Booking.payments),
            )
            .where(Booking.id == booking_id)
        )
        booking = result.scalar_one_or_none()
        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found")
        if booking.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

        detail = BookingDetail.model_validate(booking)
        detail.total_paid = sum(p.amount for p in booking.payments)
        return detail

    # ── Create booking ────────────────────────────────────────────────────────

    @staticmethod
    async def create_booking(user: User, data: BookingCreate, db: AsyncSession) -> BookingOut:
        pkg = await db.get(Package, data.package_id)
        if not pkg or not pkg.is_active:
            raise HTTPException(status_code=404, detail="Package not found or inactive")

        booking = Booking(user_id=user.id, package_id=data.package_id)
        db.add(booking)
        await db.flush()
        await db.refresh(booking)
        return BookingOut.model_validate(booking)

    # ── Profile ───────────────────────────────────────────────────────────────

    @staticmethod
    async def get_profile(user: User) -> UserOut:
        return UserOut.model_validate(user)

    @staticmethod
    async def update_profile(user: User, data: UserUpdate, db: AsyncSession) -> UserOut:
        if data.mobile and data.mobile != user.mobile:
            from sqlalchemy import select as sel
            dup = await db.execute(
                sel(User).where(User.mobile == data.mobile, User.id != user.id)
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

    @staticmethod
    async def change_password(user: User, data: ChangePasswordRequest, db: AsyncSession) -> None:
        if not verify_password(data.current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )
        user.hashed_password = hash_password(data.new_password)
        await db.flush()
