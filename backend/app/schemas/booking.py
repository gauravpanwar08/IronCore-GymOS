from datetime import datetime
from pydantic import BaseModel, field_validator

from app.models.models import PaymentTypeEnum
from app.schemas.package import PackageDetail
from app.schemas.user import UserOut


# ── Booking ───────────────────────────────────────────────────────────────────

class BookingCreate(BaseModel):
    package_id: int


class BookingOut(BaseModel):
    id: int
    user_id: int
    package_id: int
    payment_status: PaymentTypeEnum | None
    booking_date: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class BookingDetail(BookingOut):
    user: UserOut
    package: PackageDetail
    payments: list["PaymentOut"]
    total_paid: float = 0.0

    model_config = {"from_attributes": True}


# ── Payment ───────────────────────────────────────────────────────────────────

class PaymentCreate(BaseModel):
    booking_id: int
    payment_type: PaymentTypeEnum
    amount: float | None = None  # None → auto-calculate remaining balance for Full Payment

    @field_validator("amount")
    @classmethod
    def positive_amount(cls, v: float | None) -> float | None:
        if v is not None and v <= 0:
            raise ValueError("Amount must be greater than zero")
        return v


class PaymentOut(BaseModel):
    id: int
    booking_id: int
    payment_type: PaymentTypeEnum
    amount: float
    payment_date: datetime

    model_config = {"from_attributes": True}


# ── Dashboard stats ───────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_categories: int
    total_package_types: int
    total_packages: int
    total_bookings: int
    new_bookings: int          # no payment yet
    partial_payment_bookings: int
    full_payment_bookings: int


# ── Reports ───────────────────────────────────────────────────────────────────

class BookingReportQuery(BaseModel):
    from_date: str   # YYYY-MM-DD
    to_date: str     # YYYY-MM-DD


class RegistrationReportQuery(BaseModel):
    from_date: str
    to_date: str
