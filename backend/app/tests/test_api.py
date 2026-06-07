"""
tests/test_api.py — Full integration test suite.
Uses in-memory SQLite (aiosqlite) — no external services needed.
Run: pytest app/tests/ -v
"""

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.main import app
from app.db.session import Base, get_db
from app.auth.jwt import hash_password
from app.models.models import Admin, Category, Package, PackageType

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"

engine = create_async_engine(TEST_DB_URL, echo=False)
TestSession = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def override_get_db():
    async with TestSession() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


app.dependency_overrides[get_db] = override_get_db


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with TestSession() as db:
        admin = Admin(
            name="Test Admin",
            email="admin@test.com",
            hashed_password=hash_password("admin123"),
        )
        cat = Category(name="Strength")
        db.add_all([admin, cat])
        await db.flush()

        pt = PackageType(name="Monthly", category_id=cat.id)
        db.add(pt)
        await db.flush()

        pkg = Package(
            title="Basic Plan",
            category_id=cat.id,
            package_type_id=pt.id,
            duration="1 Month",
            price=1500.0,
        )
        db.add(pkg)
        await db.commit()

    yield

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture
async def admin_token(client):
    resp = await client.post("/api/v1/auth/admin/login",
                             json={"email": "admin@test.com", "password": "admin123"})
    assert resp.status_code == 200
    return resp.json()["data"]["access_token"]


@pytest_asyncio.fixture
async def member_token(client):
    # Register then login
    await client.post("/api/v1/users/register", json={
        "first_name": "John", "last_name": "Doe",
        "email": "john@test.com",
        "password": "pass1234", "confirm_password": "pass1234",
    })
    resp = await client.post("/api/v1/auth/login",
                             json={"email": "john@test.com", "password": "pass1234"})
    assert resp.status_code == 200
    return resp.json()["data"]["access_token"]


@pytest_asyncio.fixture
async def member_id(client, admin_token):
    """Returns the ID of the john@test.com member after seeding via token fixture chain."""
    resp = await client.get("/api/v1/admin/users",
                            headers={"Authorization": f"Bearer {admin_token}"})
    users = resp.json()["data"]
    john = next((u for u in users if u["email"] == "john@test.com"), None)
    return john["id"] if john else None


# ═══════════════════════════════════════════════════════════════
# AUTH TESTS
# ═══════════════════════════════════════════════════════════════

async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200


async def test_admin_login_returns_role_and_name(client):
    resp = await client.post("/api/v1/auth/admin/login",
                             json={"email": "admin@test.com", "password": "admin123"})
    assert resp.status_code == 200
    d = resp.json()["data"]
    assert d["role"] == "admin"
    assert d["full_name"] == "Test Admin"
    assert "access_token" in d
    assert "refresh_token" in d


async def test_member_login_returns_role_and_name(client):
    await client.post("/api/v1/users/register", json={
        "first_name": "Alice", "email": "alice@test.com",
        "password": "pass1234", "confirm_password": "pass1234",
    })
    resp = await client.post("/api/v1/auth/login",
                             json={"email": "alice@test.com", "password": "pass1234"})
    assert resp.status_code == 200
    d = resp.json()["data"]
    assert d["role"] == "user"
    assert d["full_name"] == "Alice"


async def test_wrong_password_rejected(client):
    resp = await client.post("/api/v1/auth/admin/login",
                             json={"email": "admin@test.com", "password": "WRONG"})
    assert resp.status_code == 401


async def test_token_refresh(client):
    resp = await client.post("/api/v1/auth/admin/login",
                             json={"email": "admin@test.com", "password": "admin123"})
    refresh_token = resp.json()["data"]["refresh_token"]
    resp2 = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert resp2.status_code == 200
    assert "access_token" in resp2.json()["data"]


async def test_invalid_refresh_token_rejected(client):
    resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": "not.a.token"})
    assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════
# MEMBER REGISTRATION TESTS
# ═══════════════════════════════════════════════════════════════

async def test_member_registration(client):
    resp = await client.post("/api/v1/users/register", json={
        "first_name": "Bob", "email": "bob@test.com",
        "password": "pass1234", "confirm_password": "pass1234",
    })
    assert resp.status_code == 201
    assert resp.json()["data"]["email"] == "bob@test.com"


async def test_duplicate_email_rejected(client):
    payload = {"first_name": "Eve", "email": "eve@test.com",
               "password": "pass1234", "confirm_password": "pass1234"}
    await client.post("/api/v1/users/register", json=payload)
    resp = await client.post("/api/v1/users/register", json=payload)
    assert resp.status_code == 409


async def test_password_mismatch_rejected(client):
    resp = await client.post("/api/v1/users/register", json={
        "first_name": "X", "email": "x@test.com",
        "password": "pass1234", "confirm_password": "DIFFERENT",
    })
    assert resp.status_code == 422


async def test_short_password_rejected(client):
    resp = await client.post("/api/v1/users/register", json={
        "first_name": "X", "email": "x2@test.com",
        "password": "ab", "confirm_password": "ab",
    })
    assert resp.status_code == 422


async def test_invalid_mobile_rejected(client):
    resp = await client.post("/api/v1/users/register", json={
        "first_name": "X", "email": "x3@test.com",
        "mobile": "123",   # not 10 digits
        "password": "pass1234", "confirm_password": "pass1234",
    })
    assert resp.status_code == 422


# ═══════════════════════════════════════════════════════════════
# MEMBER PORTAL TESTS
# ═══════════════════════════════════════════════════════════════

async def test_member_dashboard(client, member_token):
    resp = await client.get("/api/v1/member/dashboard",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200
    d = resp.json()["data"]
    assert "total_bookings" in d
    assert "total_spent" in d


async def test_member_browse_packages(client, member_token):
    resp = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


async def test_member_browse_packages_by_category(client, member_token):
    # Get category id first
    cats = await client.get("/api/v1/categories")
    cat_id = cats.json()["data"][0]["id"]
    resp = await client.get(f"/api/v1/member/packages?category_id={cat_id}",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200


async def test_member_create_booking(client, member_token):
    pkgs = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    pkg_id = pkgs.json()["data"][0]["id"]
    resp = await client.post("/api/v1/member/bookings",
                             json={"package_id": pkg_id},
                             headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 201
    assert resp.json()["data"]["payment_status"] is None


async def test_member_my_bookings(client, member_token):
    # Create a booking first
    pkgs = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    pkg_id = pkgs.json()["data"][0]["id"]
    await client.post("/api/v1/member/bookings",
                      json={"package_id": pkg_id},
                      headers={"Authorization": f"Bearer {member_token}"})

    resp = await client.get("/api/v1/member/bookings",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1
    card = resp.json()["data"][0]
    assert "package_title" in card
    assert "balance_due" in card
    assert "total_paid" in card


async def test_member_booking_detail(client, member_token):
    pkgs = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    pkg_id = pkgs.json()["data"][0]["id"]
    b = await client.post("/api/v1/member/bookings",
                          json={"package_id": pkg_id},
                          headers={"Authorization": f"Bearer {member_token}"})
    booking_id = b.json()["data"]["id"]
    resp = await client.get(f"/api/v1/member/bookings/{booking_id}",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200


async def test_member_cannot_see_others_booking(client, member_token):
    # Register a second member and create a booking
    await client.post("/api/v1/users/register", json={
        "first_name": "Spy", "email": "spy@test.com",
        "password": "pass1234", "confirm_password": "pass1234",
    })
    spy_resp = await client.post("/api/v1/auth/login",
                                 json={"email": "spy@test.com", "password": "pass1234"})
    spy_token = spy_resp.json()["data"]["access_token"]

    pkgs = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    pkg_id = pkgs.json()["data"][0]["id"]
    b = await client.post("/api/v1/member/bookings",
                          json={"package_id": pkg_id},
                          headers={"Authorization": f"Bearer {member_token}"})
    booking_id = b.json()["data"]["id"]

    # Spy tries to view John's booking
    resp = await client.get(f"/api/v1/member/bookings/{booking_id}",
                            headers={"Authorization": f"Bearer {spy_token}"})
    assert resp.status_code == 403


async def test_member_get_profile(client, member_token):
    resp = await client.get("/api/v1/member/profile",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200
    assert resp.json()["data"]["email"] == "john@test.com"


async def test_member_update_profile(client, member_token):
    resp = await client.put("/api/v1/member/profile",
                            json={"city": "Mumbai", "state": "Maharashtra"},
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200
    assert resp.json()["data"]["city"] == "Mumbai"


async def test_member_change_password(client, member_token):
    resp = await client.post("/api/v1/member/change-password", json={
        "current_password": "pass1234",
        "new_password": "newpass1234",
        "confirm_new_password": "newpass1234",
    }, headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 200


async def test_member_wrong_current_password_rejected(client, member_token):
    resp = await client.post("/api/v1/member/change-password", json={
        "current_password": "WRONG",
        "new_password": "newpass1234",
        "confirm_new_password": "newpass1234",
    }, headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 400


# ═══════════════════════════════════════════════════════════════
# ROLE ISOLATION TESTS
# ═══════════════════════════════════════════════════════════════

async def test_member_cannot_access_admin_dashboard(client, member_token):
    resp = await client.get("/api/v1/admin/dashboard",
                            headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 403


async def test_admin_cannot_access_member_portal(client, admin_token):
    resp = await client.get("/api/v1/member/dashboard",
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 401


async def test_unauthenticated_cannot_access_member_routes(client):
    resp = await client.get("/api/v1/member/dashboard")
    assert resp.status_code == 401


async def test_unauthenticated_cannot_access_admin_routes(client):
    resp = await client.get("/api/v1/admin/dashboard")
    assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════
# ADMIN MEMBER CRUD TESTS
# ═══════════════════════════════════════════════════════════════

async def test_admin_list_members(client, admin_token, member_token):
    resp = await client.get("/api/v1/admin/users",
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


async def test_admin_create_member(client, admin_token):
    resp = await client.post("/api/v1/admin/users",
                             json={
                                 "first_name": "Admin",
                                 "last_name": "Created",
                                 "email": "admincreated@test.com",
                                 "password": "pass1234",
                             },
                             headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 201
    assert resp.json()["data"]["email"] == "admincreated@test.com"


async def test_admin_create_member_duplicate_email(client, admin_token):
    payload = {"first_name": "X", "email": "dup@test.com", "password": "pass1234"}
    await client.post("/api/v1/admin/users", json=payload,
                      headers={"Authorization": f"Bearer {admin_token}"})
    resp = await client.post("/api/v1/admin/users", json=payload,
                             headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 409


async def test_admin_get_member_detail(client, admin_token, member_token):
    # Find member
    users = await client.get("/api/v1/admin/users",
                             headers={"Authorization": f"Bearer {admin_token}"})
    uid = users.json()["data"][0]["id"]
    resp = await client.get(f"/api/v1/admin/users/{uid}",
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    d = resp.json()["data"]
    assert "total_bookings" in d
    assert "active_bookings" in d


async def test_admin_update_member(client, admin_token, member_token):
    users = await client.get("/api/v1/admin/users",
                             headers={"Authorization": f"Bearer {admin_token}"})
    uid = users.json()["data"][0]["id"]
    resp = await client.put(f"/api/v1/admin/users/{uid}",
                            json={"city": "Delhi"},
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert resp.json()["data"]["city"] == "Delhi"


async def test_admin_toggle_member_status(client, admin_token, member_token):
    users = await client.get("/api/v1/admin/users",
                             headers={"Authorization": f"Bearer {admin_token}"})
    uid = users.json()["data"][0]["id"]
    original_status = users.json()["data"][0]["is_active"]

    resp = await client.post(f"/api/v1/admin/users/{uid}/toggle-status",
                             headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert resp.json()["data"]["is_active"] == (not original_status)


async def test_admin_reset_member_password(client, admin_token, member_token):
    users = await client.get("/api/v1/admin/users",
                             headers={"Authorization": f"Bearer {admin_token}"})
    uid = users.json()["data"][0]["id"]
    resp = await client.post(f"/api/v1/admin/users/{uid}/reset-password",
                             json={"new_password": "newpass999"},
                             headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200


async def test_admin_delete_member(client, admin_token):
    # Create a member to delete
    create_resp = await client.post("/api/v1/admin/users",
                                    json={"first_name": "Temp", "email": "temp@test.com",
                                          "password": "pass1234"},
                                    headers={"Authorization": f"Bearer {admin_token}"})
    uid = create_resp.json()["data"]["id"]

    del_resp = await client.delete(f"/api/v1/admin/users/{uid}",
                                   headers={"Authorization": f"Bearer {admin_token}"})
    assert del_resp.status_code == 200

    # Confirm gone
    get_resp = await client.get(f"/api/v1/admin/users/{uid}",
                                headers={"Authorization": f"Bearer {admin_token}"})
    assert get_resp.status_code == 404


async def test_admin_search_members(client, admin_token, member_token):
    resp = await client.get("/api/v1/admin/users?search=john",
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


# ═══════════════════════════════════════════════════════════════
# ADMIN BOOKING + PAYMENT TESTS
# ═══════════════════════════════════════════════════════════════

async def test_full_payment_closes_booking(client, member_token, admin_token):
    pkgs = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    pkg_id = pkgs.json()["data"][0]["id"]
    b = await client.post("/api/v1/member/bookings",
                          json={"package_id": pkg_id},
                          headers={"Authorization": f"Bearer {member_token}"})
    booking_id = b.json()["data"]["id"]

    pay = await client.post(f"/api/v1/bookings/{booking_id}/payments",
                            json={"booking_id": booking_id, "payment_type": "Full Payment"},
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert pay.status_code == 201

    detail = await client.get(f"/api/v1/bookings/{booking_id}",
                              headers={"Authorization": f"Bearer {admin_token}"})
    assert detail.json()["data"]["payment_status"] == "Full Payment"


async def test_double_full_payment_rejected(client, member_token, admin_token):
    pkgs = await client.get("/api/v1/member/packages",
                            headers={"Authorization": f"Bearer {member_token}"})
    pkg_id = pkgs.json()["data"][0]["id"]
    b = await client.post("/api/v1/member/bookings",
                          json={"package_id": pkg_id},
                          headers={"Authorization": f"Bearer {member_token}"})
    booking_id = b.json()["data"]["id"]

    await client.post(f"/api/v1/bookings/{booking_id}/payments",
                      json={"booking_id": booking_id, "payment_type": "Full Payment"},
                      headers={"Authorization": f"Bearer {admin_token}"})
    resp = await client.post(f"/api/v1/bookings/{booking_id}/payments",
                             json={"booking_id": booking_id, "payment_type": "Full Payment"},
                             headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 400


async def test_admin_dashboard_stats(client, admin_token):
    resp = await client.get("/api/v1/admin/dashboard",
                            headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    d = resp.json()["data"]
    assert "total_bookings" in d
    assert "total_categories" in d


# ═══════════════════════════════════════════════════════════════
# CATALOG TESTS
# ═══════════════════════════════════════════════════════════════

async def test_list_categories_public(client):
    resp = await client.get("/api/v1/categories")
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


async def test_create_category_requires_admin(client, member_token):
    resp = await client.post("/api/v1/categories",
                             json={"name": "Yoga"},
                             headers={"Authorization": f"Bearer {member_token}"})
    assert resp.status_code == 403


async def test_create_category_as_admin(client, admin_token):
    resp = await client.post("/api/v1/categories",
                             json={"name": "Pilates"},
                             headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 201
    assert resp.json()["data"]["name"] == "Pilates"
