"""
Admin routes — all require admin JWT.

Member management (full CRUD):
  GET    /api/v1/admin/users              list members
  POST   /api/v1/admin/users              create member
  GET    /api/v1/admin/users/{id}         member detail + booking summary
  PUT    /api/v1/admin/users/{id}         update member
  DELETE /api/v1/admin/users/{id}         delete member
  POST   /api/v1/admin/users/{id}/toggle-status
  POST   /api/v1/admin/users/{id}/reset-password
"""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_admin
from app.db.session import get_db
from app.models.models import Admin
from app.schemas.admin import AdminChangePassword, AdminOut, AdminUpdate
from app.schemas.booking import DashboardStats
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse
from app.schemas.user import (
    AdminCreateUser,
    AdminResetPassword,
    AdminUpdateUser,
    UserDetailOut,
    UserOut,
)
from app.services.admin_service import AdminService
from app.services.booking_service import BookingService

router = APIRouter(prefix="/admin", tags=["Admin"])


# ── Admin self-management ─────────────────────────────────────────────────────

@router.get("/me", response_model=APIResponse[AdminOut])
async def admin_profile(current_admin: Admin = Depends(get_current_admin)):
    return APIResponse(data=await AdminService.get_profile(current_admin))


@router.put("/me", response_model=APIResponse[AdminOut])
async def update_admin_profile(
    data: AdminUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    return APIResponse(message="Profile updated", data=await AdminService.update_profile(current_admin, data, db))


@router.post("/me/change-password", response_model=MessageResponse)
async def admin_change_password(
    data: AdminChangePassword,
    current_admin: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    await AdminService.change_password(current_admin, data, db)
    return MessageResponse(message="Password changed successfully")


# ── Dashboard ─────────────────────────────────────────────────────────────────

@router.get("/dashboard", response_model=APIResponse[DashboardStats])
async def dashboard(
    current_admin: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    return APIResponse(data=await BookingService.get_dashboard_stats(db))


# ── Member management (full CRUD) ─────────────────────────────────────────────

@router.get("/users", response_model=PaginatedResponse[UserOut])
async def list_users(
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    return await AdminService.list_users(db, search, page, page_size)


@router.post("/users", response_model=APIResponse[UserOut], status_code=status.HTTP_201_CREATED)
async def create_member(
    data: AdminCreateUser,
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await AdminService.create_member(data, db)
    return APIResponse(message="Member created successfully", data=user)


@router.get("/users/{user_id}", response_model=APIResponse[UserDetailOut])
async def get_user(
    user_id: int,
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    return APIResponse(data=await AdminService.get_user(user_id, db))


@router.put("/users/{user_id}", response_model=APIResponse[UserOut])
async def update_member(
    user_id: int,
    data: AdminUpdateUser,
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await AdminService.update_member(user_id, data, db)
    return APIResponse(message="Member updated successfully", data=user)


@router.delete("/users/{user_id}", response_model=MessageResponse)
async def delete_member(
    user_id: int,
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    await AdminService.delete_member(user_id, db)
    return MessageResponse(message="Member deleted successfully")


@router.post("/users/{user_id}/toggle-status", response_model=APIResponse[UserOut])
async def toggle_user(
    user_id: int,
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await AdminService.toggle_user_status(user_id, db)
    return APIResponse(message="Member status updated", data=user)


@router.post("/users/{user_id}/reset-password", response_model=MessageResponse)
async def reset_member_password(
    user_id: int,
    data: AdminResetPassword,
    _: Admin = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    await AdminService.reset_member_password(user_id, data, db)
    return MessageResponse(message="Password reset successfully")
