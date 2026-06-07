from fastapi import APIRouter

from app.api.routes import auth, admin, users, categories, packages, bookings, member

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(users.router)       # legacy public register + /users/me/*
api_router.include_router(member.router)       # NEW: member portal /member/*
api_router.include_router(admin.router)
api_router.include_router(categories.router)
api_router.include_router(packages.router)
api_router.include_router(bookings.router)
