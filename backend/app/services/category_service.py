"""
CategoryService: CRUD for gym categories (e.g. Yoga, Cardio, Strength).
All write operations are admin-only (enforced at the route layer).
"""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import Category
from app.schemas.common import PaginatedResponse
from app.schemas.package import CategoryCreate, CategoryOut


class CategoryService:

    @staticmethod
    async def create(data: CategoryCreate, db: AsyncSession) -> CategoryOut:
        # Prevent duplicates
        result = await db.execute(
            select(Category).where(Category.name.ilike(data.name))
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Category '{data.name}' already exists",
            )
        category = Category(name=data.name)
        db.add(category)
        await db.flush()
        await db.refresh(category)
        return CategoryOut.model_validate(category)

    @staticmethod
    async def list_all(
        db: AsyncSession,
        page: int = 1,
        page_size: int = 50,
    ) -> PaginatedResponse[CategoryOut]:
        count_q = await db.execute(select(func.count(Category.id)))
        total = count_q.scalar_one()

        result = await db.execute(
            select(Category).offset((page - 1) * page_size).limit(page_size)
        )
        cats = result.scalars().all()
        return PaginatedResponse(
            total=total,
            page=page,
            page_size=page_size,
            data=[CategoryOut.model_validate(c) for c in cats],
        )

    @staticmethod
    async def get_by_id(category_id: int, db: AsyncSession) -> CategoryOut:
        result = await db.execute(select(Category).where(Category.id == category_id))
        cat = result.scalar_one_or_none()
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        return CategoryOut.model_validate(cat)

    @staticmethod
    async def update(category_id: int, data: CategoryCreate, db: AsyncSession) -> CategoryOut:
        result = await db.execute(select(Category).where(Category.id == category_id))
        cat = result.scalar_one_or_none()
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        cat.name = data.name
        await db.flush()
        await db.refresh(cat)
        return CategoryOut.model_validate(cat)

    @staticmethod
    async def delete(category_id: int, db: AsyncSession) -> None:
        result = await db.execute(select(Category).where(Category.id == category_id))
        cat = result.scalar_one_or_none()
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        await db.delete(cat)
        await db.flush()
