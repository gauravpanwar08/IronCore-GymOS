"""
PackageService: manages PackageTypes (e.g. Monthly, Annual) and
the actual bookable Packages (title, price, duration, photo).
"""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.models import Category, Package, PackageType
from app.schemas.common import PaginatedResponse
from app.schemas.package import (
    PackageCreate,
    PackageDetail,
    PackageOut,
    PackageTypeCreate,
    PackageTypeOut,
    PackageTypeWithCategory,
    PackageUpdate,
)


class PackageTypeService:

    @staticmethod
    async def create(data: PackageTypeCreate, db: AsyncSession) -> PackageTypeOut:
        # Validate category exists
        cat = await db.get(Category, data.category_id)
        if not cat:
            raise HTTPException(status_code=404, detail="Category not found")

        pkg_type = PackageType(name=data.name, category_id=data.category_id)
        db.add(pkg_type)
        await db.flush()
        await db.refresh(pkg_type)
        return PackageTypeOut.model_validate(pkg_type)

    @staticmethod
    async def list_all(
        db: AsyncSession,
        category_id: int | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> PaginatedResponse[PackageTypeWithCategory]:
        query = select(PackageType).options(selectinload(PackageType.category))
        if category_id:
            query = query.where(PackageType.category_id == category_id)

        count_q = await db.execute(
            select(func.count()).select_from(
                select(PackageType).where(
                    PackageType.category_id == category_id if category_id else True
                ).subquery()
            )
        )
        total = count_q.scalar_one()

        result = await db.execute(query.offset((page - 1) * page_size).limit(page_size))
        items = result.scalars().all()
        return PaginatedResponse(
            total=total, page=page, page_size=page_size,
            data=[PackageTypeWithCategory.model_validate(i) for i in items],
        )

    @staticmethod
    async def delete(pkg_type_id: int, db: AsyncSession) -> None:
        obj = await db.get(PackageType, pkg_type_id)
        if not obj:
            raise HTTPException(status_code=404, detail="Package type not found")
        await db.delete(obj)
        await db.flush()


class PackageService:

    @staticmethod
    async def create(data: PackageCreate, db: AsyncSession) -> PackageOut:
        # Validate foreign keys
        if not await db.get(Category, data.category_id):
            raise HTTPException(status_code=404, detail="Category not found")
        if not await db.get(PackageType, data.package_type_id):
            raise HTTPException(status_code=404, detail="Package type not found")

        pkg = Package(**data.model_dump())
        db.add(pkg)
        await db.flush()
        await db.refresh(pkg)
        return PackageOut.model_validate(pkg)

    @staticmethod
    async def list_all(
        db: AsyncSession,
        category_id: int | None = None,
        active_only: bool = False,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[PackageDetail]:
        query = select(Package).options(
            selectinload(Package.category),
            selectinload(Package.package_type),
        )
        if category_id:
            query = query.where(Package.category_id == category_id)
        if active_only:
            query = query.where(Package.is_active == True)

        count_q = await db.execute(select(func.count()).select_from(query.subquery()))
        total = count_q.scalar_one()

        result = await db.execute(query.offset((page - 1) * page_size).limit(page_size))
        pkgs = result.scalars().all()
        return PaginatedResponse(
            total=total, page=page, page_size=page_size,
            data=[PackageDetail.model_validate(p) for p in pkgs],
        )

    @staticmethod
    async def get_by_id(pkg_id: int, db: AsyncSession) -> PackageDetail:
        result = await db.execute(
            select(Package)
            .options(selectinload(Package.category), selectinload(Package.package_type))
            .where(Package.id == pkg_id)
        )
        pkg = result.scalar_one_or_none()
        if not pkg:
            raise HTTPException(status_code=404, detail="Package not found")
        return PackageDetail.model_validate(pkg)

    @staticmethod
    async def update(pkg_id: int, data: PackageUpdate, db: AsyncSession) -> PackageOut:
        result = await db.execute(select(Package).where(Package.id == pkg_id))
        pkg = result.scalar_one_or_none()
        if not pkg:
            raise HTTPException(status_code=404, detail="Package not found")

        for field, value in data.model_dump(exclude_none=True).items():
            setattr(pkg, field, value)
        await db.flush()
        await db.refresh(pkg)
        return PackageOut.model_validate(pkg)

    @staticmethod
    async def delete(pkg_id: int, db: AsyncSession) -> None:
        result = await db.execute(select(Package).where(Package.id == pkg_id))
        pkg = result.scalar_one_or_none()
        if not pkg:
            raise HTTPException(status_code=404, detail="Package not found")
        await db.delete(pkg)
        await db.flush()
