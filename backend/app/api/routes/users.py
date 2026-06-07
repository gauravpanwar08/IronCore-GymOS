"""
User (member) routes
  POST   /api/v1/users/register
  GET    /api/v1/users/me
  PUT    /api/v1/users/me
  POST   /api/v1/users/me/change-password
  GET    /api/v1/users/me/bookings
  GET    /api/v1/users/me/bookings/{booking_id}
  POST   /api/v1/users/me/bookings          → create booking
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_user
from app.db.session import get_db
from app.models.models import User
from app.schemas.booking import BookingCreate, BookingDetail, BookingOut
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse
from app.schemas.user import ChangePasswordRequest, UserOut, UserRegister, UserUpdate
from app.services.booking_service import BookingService
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])


# ── Registration (public) ─────────────────────────────────────────────────────

@router.post("/register", response_model=APIResponse[UserOut], status_code=201)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    user = await UserService.register(data, db)
    return APIResponse(message="Registration successful", data=user)


# ── Profile ───────────────────────────────────────────────────────────────────

@router.get("/me", response_model=APIResponse[UserOut])
async def get_profile(current_user: User = Depends(get_current_user)):
    profile = await UserService.get_profile(current_user)
    return APIResponse(data=profile)


@router.put("/me", response_model=APIResponse[UserOut])
async def update_profile(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    updated = await UserService.update_profile(current_user, data, db)
    return APIResponse(message="Profile updated", data=updated)


@router.post("/me/change-password", response_model=MessageResponse)
async def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await UserService.change_password(current_user, data, db)
    return MessageResponse(message="Password changed successfully")


# ── Bookings (member view) ────────────────────────────────────────────────────

@router.get("/me/bookings", response_model=PaginatedResponse[BookingDetail])
async def my_bookings(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await BookingService.user_booking_history(current_user, db, page, page_size)


@router.post("/me/bookings", response_model=APIResponse[BookingOut], status_code=201)
async def create_booking(
    data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    booking = await BookingService.create_booking(current_user, data, db)
    return APIResponse(message="Booking created successfully", data=booking)


@router.get("/me/bookings/{booking_id}", response_model=APIResponse[BookingDetail])
async def booking_detail(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    detail = await BookingService.get_booking_detail(booking_id, db)
    # Ensure the booking belongs to this user
    if detail.user_id != current_user.id:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return APIResponse(data=detail)
