from datetime import datetime
from pydantic import BaseModel, EmailStr


class AdminUpdate(BaseModel):
    name: str | None = None
    mobile: str | None = None


class AdminOut(BaseModel):
    id: int
    name: str
    email: str
    mobile: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminChangePassword(BaseModel):
    current_password: str
    new_password: str
    confirm_new_password: str
