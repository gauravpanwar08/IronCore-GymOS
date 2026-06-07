"""
Member portal routes — all require member (user) JWT.

  GET  /api/v1/member/dashboard
  GET  /api/v1/member/packages
  GET  /api/v1/member/bookings
  POST /api/v1/member/bookings
  GET  /api/v1/member/bookings/{id}
  GET  /api/v1/member/profile
  PUT  /api/v1/member/profile
  POST /api/v1/member/change-password
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_user
from app.db.session import get_db
from app.models.models import User
from app.schemas.booking import BookingCreate, BookingDetail, BookingOut
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse
from app.schemas.member import MemberBookingCard, MemberDashboardStats, PackageCard
from app.schemas.user import ChangePasswordRequest, UserOut, UserUpdate
from app.services.member_service import MemberService

router = APIRouter(prefix="/member", tags=["Member Portal"])


# ── Dashboard ─────────────────────────────────────────────────────────────────

@router.get("/dashboard", response_model=APIResponse[MemberDashboardStats])
async def member_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stats = await MemberService.get_dashboard(current_user, db)
    return APIResponse(data=stats)


# ── Package catalog ───────────────────────────────────────────────────────────

@router.get("/packages", response_model=PaginatedResponse[PackageCard])
async def browse_packages(
    category_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await MemberService.browse_packages(db, category_id, page, page_size)


# ── My bookings ───────────────────────────────────────────────────────────────

@router.get("/bookings", response_model=PaginatedResponse[MemberBookingCard])
async def my_bookings(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await MemberService.my_bookings(current_user, db, page, page_size)


@router.post("/bookings", response_model=APIResponse[BookingOut], status_code=201)
async def create_booking(
    data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    booking = await MemberService.create_booking(current_user, data, db)
    return APIResponse(message="Booking created successfully", data=booking)


@router.get("/bookings/{booking_id}", response_model=APIResponse[BookingDetail])
async def booking_detail(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    detail = await MemberService.booking_detail(booking_id, current_user, db)
    return APIResponse(data=detail)


# ── Profile ───────────────────────────────────────────────────────────────────

@router.get("/profile", response_model=APIResponse[UserOut])
async def get_profile(current_user: User = Depends(get_current_user)):
    return APIResponse(data=await MemberService.get_profile(current_user))


@router.put("/profile", response_model=APIResponse[UserOut])
async def update_profile(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    updated = await MemberService.update_profile(current_user, data, db)
    return APIResponse(message="Profile updated", data=updated)


@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await MemberService.change_password(current_user, data, db)
    return MessageResponse(message="Password changed successfully")
