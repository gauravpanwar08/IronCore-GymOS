"""
Booking & Payment routes (admin)
  GET  /api/v1/bookings                  list all (filterable by status)
  GET  /api/v1/bookings/{id}             booking detail
  POST /api/v1/bookings/{id}/payments    record a payment (partial or full)
  GET  /api/v1/bookings/reports/bookings      date-range booking report
  GET  /api/v1/bookings/reports/registrations date-range registration report
"""

from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_admin
from app.db.session import get_db
from app.schemas.booking import BookingDetail, DashboardStats, PaymentCreate, PaymentOut
from app.schemas.common import APIResponse, PaginatedResponse
from app.schemas.user import UserOut
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["Bookings"], dependencies=[Depends(get_current_admin)])


@router.get("", response_model=PaginatedResponse[BookingDetail])
async def list_bookings(
    status: str = Query("all", description="new | partial | full | all"),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    return await BookingService.list_bookings(db, status, search, page, page_size)


@router.get("/reports/bookings", response_model=APIResponse[list[BookingDetail]])
async def booking_report(
    from_date: date = Query(...),
    to_date: date = Query(...),
    db: AsyncSession = Depends(get_db),
):
    data = await BookingService.booking_report(from_date, to_date, db)
    return APIResponse(data=data)


@router.get("/reports/registrations", response_model=APIResponse[list[UserOut]])
async def registration_report(
    from_date: date = Query(...),
    to_date: date = Query(...),
    db: AsyncSession = Depends(get_db),
):
    data = await BookingService.registration_report(from_date, to_date, db)
    return APIResponse(data=data)


@router.get("/{booking_id}", response_model=APIResponse[BookingDetail])
async def get_booking(booking_id: int, db: AsyncSession = Depends(get_db)):
    detail = await BookingService.get_booking_detail(booking_id, db)
    return APIResponse(data=detail)


@router.post("/{booking_id}/payments", response_model=APIResponse[PaymentOut], status_code=201)
async def record_payment(
    booking_id: int,
    data: PaymentCreate,
    db: AsyncSession = Depends(get_db),
):
    # Ensure path param matches body
    data.booking_id = booking_id
    payment = await BookingService.record_payment(data, db)
    return APIResponse(message="Payment recorded", data=payment)
