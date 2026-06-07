"""
Category routes
  GET    /api/v1/categories          (public)
  GET    /api/v1/categories/{id}     (public)
  POST   /api/v1/categories          (admin)
  PUT    /api/v1/categories/{id}     (admin)
  DELETE /api/v1/categories/{id}     (admin)
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_admin
from app.db.session import get_db
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse
from app.schemas.package import CategoryCreate, CategoryOut
from app.services.category_service import CategoryService

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=PaginatedResponse[CategoryOut])
async def list_categories(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    return await CategoryService.list_all(db, page, page_size)


@router.get("/{category_id}", response_model=APIResponse[CategoryOut])
async def get_category(category_id: int, db: AsyncSession = Depends(get_db)):
    cat = await CategoryService.get_by_id(category_id, db)
    return APIResponse(data=cat)


@router.post("", response_model=APIResponse[CategoryOut], status_code=201,
             dependencies=[Depends(get_current_admin)])
async def create_category(data: CategoryCreate, db: AsyncSession = Depends(get_db)):
    cat = await CategoryService.create(data, db)
    return APIResponse(message="Category created", data=cat)


@router.put("/{category_id}", response_model=APIResponse[CategoryOut],
            dependencies=[Depends(get_current_admin)])
async def update_category(
    category_id: int, data: CategoryCreate, db: AsyncSession = Depends(get_db)
):
    cat = await CategoryService.update(category_id, data, db)
    return APIResponse(message="Category updated", data=cat)


@router.delete("/{category_id}", response_model=MessageResponse,
               dependencies=[Depends(get_current_admin)])
async def delete_category(category_id: int, db: AsyncSession = Depends(get_db)):
    await CategoryService.delete(category_id, db)
    return MessageResponse(message="Category deleted")
