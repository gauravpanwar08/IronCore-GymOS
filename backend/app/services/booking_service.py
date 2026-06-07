"""
BookingService: all business logic around gym membership bookings and payments.

Payment flow (mirrored from legacy PHP):
  - A booking is created with payment_status = NULL (new/pending).
  - A "Partial Payment" sets payment_status = PARTIAL and records a Payment row.
  - A "Full Payment" sets payment_status = FULL and records a Payment row for
    the remaining balance (or the full price if no prior partial).
  - Multiple partial payments are allowed before full payment.
"""

from datetime import date, datetime
from typing import Literal

from fastapi import HTTPException, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.models import Booking, Package, Payment, PaymentTypeEnum, User
from app.schemas.booking import (
    BookingCreate,
    BookingDetail,
    BookingOut,
    DashboardStats,
    PaymentCreate,
    PaymentOut,
)
from app.schemas.common import PaginatedResponse


class BookingService:

    # ── Create booking ────────────────────────────────────────────────────────

    @staticmethod
    async def create_booking(
        user: User, data: BookingCreate, db: AsyncSession
    ) -> BookingOut:
        pkg = await db.get(Package, data.package_id)
        if not pkg or not pkg.is_active:
            raise HTTPException(status_code=404, detail="Package not found or inactive")

        booking = Booking(user_id=user.id, package_id=data.package_id)
        db.add(booking)
        await db.flush()
        await db.refresh(booking)
        return BookingOut.model_validate(booking)

    # ── Record payment ────────────────────────────────────────────────────────

    @staticmethod
    async def record_payment(
        data: PaymentCreate, db: AsyncSession
    ) -> PaymentOut:
        # Load booking with its package (need price) and existing payments
        result = await db.execute(
            select(Booking)
            .options(selectinload(Booking.payments), selectinload(Booking.package))
            .where(Booking.id == data.booking_id)
        )
        booking = result.scalar_one_or_none()
        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found")

        if booking.payment_status == PaymentTypeEnum.FULL:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This booking is already fully paid",
            )

        package_price = booking.package.price
        total_paid = sum(p.amount for p in booking.payments)
        remaining = package_price - total_paid

        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No outstanding balance on this booking",
            )

        if data.payment_type == PaymentTypeEnum.FULL:
            # Pay whatever remains
            amount = remaining
        else:
            # Partial — caller must specify an amount
            if not data.amount:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Amount is required for partial payments",
                )
            if data.amount > remaining:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Amount exceeds outstanding balance of {remaining:.2f}",
                )
            amount = data.amount

        payment = Payment(
            booking_id=booking.id,
            payment_type=data.payment_type,
            amount=amount,
        )
        db.add(payment)

        # Update booking payment_status
        new_total = total_paid + amount
        if new_total >= package_price:
            booking.payment_status = PaymentTypeEnum.FULL
        else:
            booking.payment_status = PaymentTypeEnum.PARTIAL

        await db.flush()
        await db.refresh(payment)
        return PaymentOut.model_validate(payment)

    # ── Get single booking detail ─────────────────────────────────────────────

    @staticmethod
    async def get_booking_detail(booking_id: int, db: AsyncSession) -> BookingDetail:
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

        detail = BookingDetail.model_validate(booking)
        detail.total_paid = sum(p.amount for p in booking.payments)
        return detail

    # ── List bookings (admin view) ────────────────────────────────────────────

    @staticmethod
    async def list_bookings(
        db: AsyncSession,
        payment_status: Literal["new", "partial", "full", "all"] = "all",
        search: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[BookingDetail]:
        query = select(Booking).options(
            selectinload(Booking.user),
            selectinload(Booking.package).selectinload(Package.category),
            selectinload(Booking.package).selectinload(Package.package_type),
            selectinload(Booking.payments),
        )

        if payment_status == "new":
            query = query.where(Booking.payment_status.is_(None))
        elif payment_status == "partial":
            query = query.where(Booking.payment_status == PaymentTypeEnum.PARTIAL)
        elif payment_status == "full":
            query = query.where(Booking.payment_status == PaymentTypeEnum.FULL)

        if search:
            pattern = f"%{search}%"
            query = query.join(Booking.user).where(
                User.first_name.ilike(pattern)
                | User.last_name.ilike(pattern)
                | User.email.ilike(pattern)
            )

        count_q = await db.execute(select(func.count()).select_from(query.subquery()))
        total = count_q.scalar_one()

        result = await db.execute(
            query.order_by(Booking.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        bookings = result.scalars().all()

        items = []
        for b in bookings:
            detail = BookingDetail.model_validate(b)
            detail.total_paid = sum(p.amount for p in b.payments)
            items.append(detail)

        return PaginatedResponse(total=total, page=page, page_size=page_size, data=items)

    # ── User booking history ──────────────────────────────────────────────────

    @staticmethod
    async def user_booking_history(
        user: User,
        db: AsyncSession,
        page: int = 1,
        page_size: int = 10,
    ) -> PaginatedResponse[BookingDetail]:
        query = (
            select(Booking)
            .options(
                selectinload(Booking.package).selectinload(Package.category),
                selectinload(Booking.package).selectinload(Package.package_type),
                selectinload(Booking.payments),
            )
            .where(Booking.user_id == user.id)
        )

        count_q = await db.execute(select(func.count()).select_from(query.subquery()))
        total = count_q.scalar_one()

        result = await db.execute(
            query.order_by(Booking.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        bookings = result.scalars().all()

        items = []
        for b in bookings:
            detail = BookingDetail.model_validate(b)
            detail.total_paid = sum(p.amount for p in b.payments)
            items.append(detail)

        return PaginatedResponse(total=total, page=page, page_size=page_size, data=items)

    # ── Dashboard stats ───────────────────────────────────────────────────────

    @staticmethod
    async def get_dashboard_stats(db: AsyncSession) -> DashboardStats:
        from app.models.models import Category, PackageType, Package

        total_categories = (await db.execute(select(func.count(Category.id)))).scalar_one()
        total_pkg_types = (await db.execute(select(func.count(PackageType.id)))).scalar_one()
        total_pkgs = (await db.execute(select(func.count(Package.id)))).scalar_one()
        total_bookings = (await db.execute(select(func.count(Booking.id)))).scalar_one()

        new_q = await db.execute(
            select(func.count(Booking.id)).where(Booking.payment_status.is_(None))
        )
        partial_q = await db.execute(
            select(func.count(Booking.id)).where(
                Booking.payment_status == PaymentTypeEnum.PARTIAL
            )
        )
        full_q = await db.execute(
            select(func.count(Booking.id)).where(
                Booking.payment_status == PaymentTypeEnum.FULL
            )
        )

        return DashboardStats(
            total_categories=total_categories,
            total_package_types=total_pkg_types,
            total_packages=total_pkgs,
            total_bookings=total_bookings,
            new_bookings=new_q.scalar_one(),
            partial_payment_bookings=partial_q.scalar_one(),
            full_payment_bookings=full_q.scalar_one(),
        )

    # ── Date-range booking report ─────────────────────────────────────────────

    @staticmethod
    async def booking_report(
        from_date: date,
        to_date: date,
        db: AsyncSession,
    ) -> list[BookingDetail]:
        from datetime import timedelta

        start = datetime(from_date.year, from_date.month, from_date.day)
        end = datetime(to_date.year, to_date.month, to_date.day, 23, 59, 59)

        result = await db.execute(
            select(Booking)
            .options(
                selectinload(Booking.user),
                selectinload(Booking.package).selectinload(Package.category),
                selectinload(Booking.package).selectinload(Package.package_type),
                selectinload(Booking.payments),
            )
            .where(and_(Booking.booking_date >= start, Booking.booking_date <= end))
            .order_by(Booking.booking_date.desc())
        )
        bookings = result.scalars().all()
        items = []
        for b in bookings:
            detail = BookingDetail.model_validate(b)
            detail.total_paid = sum(p.amount for p in b.payments)
            items.append(detail)
        return items

    # ── Date-range registration report ───────────────────────────────────────

    @staticmethod
    async def registration_report(
        from_date: date,
        to_date: date,
        db: AsyncSession,
    ) -> list:
        from datetime import timedelta
        from app.schemas.user import UserOut

        start = datetime(from_date.year, from_date.month, from_date.day)
        end = datetime(to_date.year, to_date.month, to_date.day, 23, 59, 59)

        result = await db.execute(
            select(User)
            .where(and_(User.created_at >= start, User.created_at <= end))
            .order_by(User.created_at.desc())
        )
        users = result.scalars().all()
        return [UserOut.model_validate(u) for u in users]
