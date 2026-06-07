"""
Member portal schemas — responses tailored for the member-facing UI.
These are distinct from admin-facing schemas to keep each view's
shape independent and evolvable.
"""

from datetime import datetime
from pydantic import BaseModel

from app.models.models import PaymentTypeEnum
from app.schemas.package import CategoryOut, PackageDetail


# ── Member dashboard stats ────────────────────────────────────────────────────

class MemberDashboardStats(BaseModel):
    total_bookings: int
    active_bookings: int        # fully paid
    pending_bookings: int       # new (no payment)
    partial_bookings: int       # partially paid
    total_spent: float          # sum of all payments made


# ── Compact booking card for member portal ────────────────────────────────────

class MemberBookingCard(BaseModel):
    id: int
    package_title: str
    category_name: str
    duration: str | None
    price: float
    total_paid: float
    balance_due: float
    payment_status: PaymentTypeEnum | None
    booking_date: datetime

    model_config = {"from_attributes": True}


# ── Package card for member browse ────────────────────────────────────────────

class PackageCard(BaseModel):
    id: int
    title: str
    category_name: str
    package_type_name: str
    duration: str | None
    price: float
    description: str | None
    photo_url: str | None
    is_active: bool

    model_config = {"from_attributes": True}
