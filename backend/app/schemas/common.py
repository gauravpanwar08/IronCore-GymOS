"""
Shared response schemas and pagination helpers.
"""

from typing import Generic, TypeVar
from pydantic import BaseModel

T = TypeVar("T")


class APIResponse(BaseModel, Generic[T]):
    success: bool = True
    message: str = "OK"
    data: T | None = None


class PaginatedResponse(BaseModel, Generic[T]):
    success: bool = True
    total: int
    page: int
    page_size: int
    data: list[T]


class MessageResponse(BaseModel):
    success: bool = True
    message: str
