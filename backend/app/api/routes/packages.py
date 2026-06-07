"""
Package routes
  GET    /api/v1/package-types               (public)
  POST   /api/v1/package-types               (admin)
  DELETE /api/v1/package-types/{id}          (admin)

  GET    /api/v1/packages                    (public)
  GET    /api/v1/packages/{id}               (public)
  POST   /api/v1/packages                    (admin)
  PUT    /api/v1/packages/{id}               (admin)
  DELETE /api/v1/packages/{id}               (admin)
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_admin
from app.db.session import get_db
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse
from app.schemas.package import (
    PackageCreate,
    PackageDetail,
    PackageOut,
    PackageTypeCreate,
    PackageTypeWithCategory,
    PackageUpdate,
)
from app.services.package_service import PackageService, PackageTypeService

router = APIRouter(tags=["Packages"])


# ── PackageTypes ──────────────────────────────────────────────────────────────

@router.get("/package-types", response_model=PaginatedResponse[PackageTypeWithCategory])
async def list_package_types(
    category_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    return await PackageTypeService.list_all(db, category_id, page, page_size)


@router.post("/package-types", response_model=APIResponse[PackageTypeWithCategory],
             status_code=201, dependencies=[Depends(get_current_admin)])
async def create_package_type(data: PackageTypeCreate, db: AsyncSession = Depends(get_db)):
    # Re-fetch with relationship loaded
    from app.models.models import PackageType
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    pkg_type = await PackageTypeService.create(data, db)
    result = await db.execute(
        select(PackageType)
        .options(selectinload(PackageType.category))
        .where(PackageType.id == pkg_type.id)
    )
    obj = result.scalar_one()
    from app.schemas.package import PackageTypeWithCategory as PWC
    return APIResponse(message="Package type created", data=PWC.model_validate(obj))


@router.delete("/package-types/{pkg_type_id}", response_model=MessageResponse,
               dependencies=[Depends(get_current_admin)])
async def delete_package_type(pkg_type_id: int, db: AsyncSession = Depends(get_db)):
    await PackageTypeService.delete(pkg_type_id, db)
    return MessageResponse(message="Package type deleted")


# ── Packages ──────────────────────────────────────────────────────────────────

@router.get("/packages", response_model=PaginatedResponse[PackageDetail])
async def list_packages(
    category_id: int | None = Query(None),
    active_only: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    return await PackageService.list_all(db, category_id, active_only, page, page_size)


@router.get("/packages/{pkg_id}", response_model=APIResponse[PackageDetail])
async def get_package(pkg_id: int, db: AsyncSession = Depends(get_db)):
    pkg = await PackageService.get_by_id(pkg_id, db)
    return APIResponse(data=pkg)


@router.post("/packages", response_model=APIResponse[PackageOut], status_code=201,
             dependencies=[Depends(get_current_admin)])
async def create_package(data: PackageCreate, db: AsyncSession = Depends(get_db)):
    pkg = await PackageService.create(data, db)
    return APIResponse(message="Package created", data=pkg)


@router.put("/packages/{pkg_id}", response_model=APIResponse[PackageOut],
            dependencies=[Depends(get_current_admin)])
async def update_package(
    pkg_id: int, data: PackageUpdate, db: AsyncSession = Depends(get_db)
):
    pkg = await PackageService.update(pkg_id, data, db)
    return APIResponse(message="Package updated", data=pkg)


@router.delete("/packages/{pkg_id}", response_model=MessageResponse,
               dependencies=[Depends(get_current_admin)])
async def delete_package(pkg_id: int, db: AsyncSession = Depends(get_db)):
    await PackageService.delete(pkg_id, db)
    return MessageResponse(message="Package deleted")
