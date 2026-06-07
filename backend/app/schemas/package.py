from datetime import datetime
from pydantic import BaseModel, field_validator


# ── Category ──────────────────────────────────────────────────────────────────

class CategoryCreate(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Category name cannot be blank")
        return v.strip()


class CategoryOut(BaseModel):
    id: int
    name: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── PackageType ───────────────────────────────────────────────────────────────

class PackageTypeCreate(BaseModel):
    name: str
    category_id: int

    @field_validator("name")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Package type name cannot be blank")
        return v.strip()


class PackageTypeOut(BaseModel):
    id: int
    name: str
    category_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class PackageTypeWithCategory(PackageTypeOut):
    category: CategoryOut


# ── Package ───────────────────────────────────────────────────────────────────

class PackageCreate(BaseModel):
    title: str
    category_id: int
    package_type_id: int
    duration: str | None = None
    price: float
    photo_url: str | None = None
    description: str | None = None

    @field_validator("price")
    @classmethod
    def positive_price(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Price must be greater than zero")
        return v


class PackageUpdate(BaseModel):
    title: str | None = None
    category_id: int | None = None
    package_type_id: int | None = None
    duration: str | None = None
    price: float | None = None
    photo_url: str | None = None
    description: str | None = None
    is_active: bool | None = None


class PackageOut(BaseModel):
    id: int
    title: str
    category_id: int
    package_type_id: int
    duration: str | None
    price: float
    photo_url: str | None
    description: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PackageDetail(PackageOut):
    category: CategoryOut
    package_type: PackageTypeOut
