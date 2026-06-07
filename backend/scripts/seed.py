"""
scripts/seed.py

Run once to populate a fresh database with:
  - 1 default admin account
  - Sample categories, package types, and packages

Usage:
  python -m scripts.seed
"""

import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import hash_password
from app.db.session import AsyncSessionLocal, engine
from app.models.models import Admin, Base, Category, Package, PackageType


ADMIN_EMAIL = "admin@gym.com"
ADMIN_PASSWORD = "Admin@1234"


async def seed():
    # Create tables if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        await seed_admin(db)
        await seed_categories(db)
        print("\n✅  Seed complete.")
        print(f"   Admin login → {ADMIN_EMAIL} / {ADMIN_PASSWORD}")


async def seed_admin(db: AsyncSession):
    result = await db.execute(select(Admin).where(Admin.email == ADMIN_EMAIL))
    if result.scalar_one_or_none():
        print("ℹ️  Admin already exists, skipping.")
        return

    admin = Admin(
        name="Super Admin",
        email=ADMIN_EMAIL,
        mobile="9000000000",
        hashed_password=hash_password(ADMIN_PASSWORD),
    )
    db.add(admin)
    await db.commit()
    print(f"✅  Admin created: {ADMIN_EMAIL}")


async def seed_categories(db: AsyncSession):
    categories_data = [
        {
            "name": "Strength Training",
            "types": ["Monthly", "Quarterly", "Annual"],
            "packages": [
                {"title": "Strength Basic", "duration": "1 Month", "price": 1500.0},
                {"title": "Strength Pro", "duration": "3 Months", "price": 4000.0},
                {"title": "Strength Elite", "duration": "1 Year", "price": 14000.0},
            ],
        },
        {
            "name": "Yoga",
            "types": ["Monthly", "Annual"],
            "packages": [
                {"title": "Yoga Starter", "duration": "1 Month", "price": 1200.0},
                {"title": "Yoga Annual", "duration": "1 Year", "price": 12000.0},
            ],
        },
        {
            "name": "Cardio",
            "types": ["Monthly", "Quarterly"],
            "packages": [
                {"title": "Cardio Blast", "duration": "1 Month", "price": 1000.0},
                {"title": "Cardio Quarterly", "duration": "3 Months", "price": 2800.0},
            ],
        },
    ]

    for cat_data in categories_data:
        # Create or get category
        result = await db.execute(
            select(Category).where(Category.name == cat_data["name"])
        )
        cat = result.scalar_one_or_none()
        if not cat:
            cat = Category(name=cat_data["name"])
            db.add(cat)
            await db.flush()
            print(f"   + Category: {cat.name}")

        # Create package types
        type_map = {}
        for type_name in cat_data["types"]:
            result = await db.execute(
                select(PackageType).where(
                    PackageType.name == type_name,
                    PackageType.category_id == cat.id,
                )
            )
            pt = result.scalar_one_or_none()
            if not pt:
                pt = PackageType(name=type_name, category_id=cat.id)
                db.add(pt)
                await db.flush()
            type_map[type_name] = pt

        # Create packages (first type used as default)
        default_type = list(type_map.values())[0]
        for pkg_data in cat_data["packages"]:
            result = await db.execute(
                select(Package).where(
                    Package.title == pkg_data["title"],
                    Package.category_id == cat.id,
                )
            )
            if not result.scalar_one_or_none():
                pkg = Package(
                    title=pkg_data["title"],
                    category_id=cat.id,
                    package_type_id=default_type.id,
                    duration=pkg_data["duration"],
                    price=pkg_data["price"],
                )
                db.add(pkg)
                print(f"      + Package: {pkg.title} (₹{pkg.price})")

    await db.commit()


if __name__ == "__main__":
    asyncio.run(seed())
