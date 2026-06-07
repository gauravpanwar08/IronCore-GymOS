"""
Auth routes
  POST /api/v1/auth/login        → user login
  POST /api/v1/auth/admin/login  → admin login
  POST /api/v1/auth/refresh      → refresh access token
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.auth import LoginRequest, RefreshRequest, TokenResponse
from app.schemas.common import APIResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=APIResponse[TokenResponse])
async def user_login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    tokens = await AuthService.login_user(data, db)
    return APIResponse(message="Login successful", data=tokens)


@router.post("/admin/login", response_model=APIResponse[TokenResponse])
async def admin_login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    tokens = await AuthService.login_admin(data, db)
    return APIResponse(message="Login successful", data=tokens)


@router.post("/refresh", response_model=APIResponse[TokenResponse])
async def refresh_token(data: RefreshRequest, db: AsyncSession = Depends(get_db)):
    tokens = await AuthService.refresh(data.refresh_token, db)
    return APIResponse(message="Token refreshed", data=tokens)
