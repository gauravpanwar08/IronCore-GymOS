"""
Reusable FastAPI auth dependencies.

  get_current_user   → authenticated User ORM object  (role: user)
  get_current_admin  → authenticated Admin ORM object (role: admin)
  RoleChecker        → callable dependency factory for explicit role enforcement

All dependencies raise clean 401/403 HTTP exceptions — never 500.
"""

from typing import Literal

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import decode_token
from app.db.session import get_db
from app.models.models import Admin, User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

_CREDENTIALS_EXC = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


# ── Member (User) guard ───────────────────────────────────────────────────────

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    try:
        token_data = decode_token(token)
    except InvalidTokenError:
        raise _CREDENTIALS_EXC

    if token_data.role != "user":
        raise _CREDENTIALS_EXC

    result = await db.execute(select(User).where(User.id == int(token_data.sub)))
    user = result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise _CREDENTIALS_EXC
    return user


# ── Admin guard ───────────────────────────────────────────────────────────────

async def get_current_admin(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Admin:
    try:
        token_data = decode_token(token)
    except InvalidTokenError:
        raise _CREDENTIALS_EXC

    if token_data.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )

    result = await db.execute(select(Admin).where(Admin.id == int(token_data.sub)))
    admin = result.scalar_one_or_none()
    if admin is None or not admin.is_active:
        raise _CREDENTIALS_EXC
    return admin


# ── Generic role checker (factory) ───────────────────────────────────────────

class RoleChecker:
    """
    Usage:
        require_admin  = RoleChecker("admin")
        require_member = RoleChecker("user")

        @router.get("/secret", dependencies=[Depends(require_admin)])
        async def secret(): ...
    """

    def __init__(self, required_role: Literal["user", "admin"]) -> None:
        self.required_role = required_role

    async def __call__(
        self,
        token: str = Depends(oauth2_scheme),
        db: AsyncSession = Depends(get_db),
    ) -> User | Admin:
        try:
            token_data = decode_token(token)
        except InvalidTokenError:
            raise _CREDENTIALS_EXC

        if token_data.role != self.required_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access requires role: {self.required_role}",
            )

        subject_id = int(token_data.sub)

        if self.required_role == "admin":
            result = await db.execute(select(Admin).where(Admin.id == subject_id))
            entity = result.scalar_one_or_none()
        else:
            result = await db.execute(select(User).where(User.id == subject_id))
            entity = result.scalar_one_or_none()

        if entity is None or not entity.is_active:
            raise _CREDENTIALS_EXC

        return entity


# Pre-built instances for direct use in `dependencies=[...]`
require_admin  = RoleChecker("admin")
require_member = RoleChecker("user")
