# 🏋️ Gym Management System — FastAPI Backend

A professional Python/FastAPI backend rebuilt from a legacy PHP codebase.
Full feature parity with the original system plus dramatically improved
architecture, security, and scalability.

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Legacy System Analysis](#legacy-system-analysis)
3. [Architecture](#architecture)
4. [API Reference](#api-reference)
5. [Setup & Installation](#setup--installation)
6. [Docker Deployment](#docker-deployment)
7. [Database Migrations](#database-migrations)
8. [Testing](#testing)
9. [Security Improvements](#security-improvements)
10. [Engineering Decisions](#engineering-decisions)

---

## Project Overview

A full-featured gym membership management platform serving two types of users:

| Actor | Capabilities |
|-------|-------------|
| **Admin** | Manage categories, packages, view all bookings, process payments, run reports, manage members |
| **Member (User)** | Register, browse packages, create bookings, view payment history |

### Core Business Domains

- **Catalog**: Categories → Package Types → Packages (the bookable products)
- **Bookings**: Members book packages; start with no payment status
- **Payments**: Support partial and full payment; tracks outstanding balance
- **Reports**: Date-range reports for bookings and registrations

---

## Legacy System Analysis

### Original PHP Codebase — Key Findings

**Files analyzed:**
| PHP File | Purpose |
|----------|---------|
| `config.php` | DB connection with hardcoded root credentials |
| `login.php` | MD5-hashed passwords, plain PHP sessions |
| `registration.php` | Raw PDO queries, no input sanitization |
| `add-category.php` | Direct INSERT with no CSRF protection |
| `add-package.php` | File uploads with no type/size validation |
| `ajaxfile.php` | God-object AJAX handler for all admin operations |
| `booking-details.php` | Inline HTML + SQL with no pagination |
| `report-booking.php` | Raw date-string concatenation in SQL |

### Security Vulnerabilities Found

| Vulnerability | Severity | Fix Applied |
|---|---|---|
| MD5 password hashing | 🔴 Critical | bcrypt via passlib |
| Hardcoded DB credentials | 🔴 Critical | `.env` + pydantic-settings |
| No CSRF protection | 🔴 Critical | Stateless JWT — CSRF irrelevant |
| SQL via string concatenation | 🔴 Critical | SQLAlchemy ORM (parameterized) |
| No input validation | 🟠 High | Pydantic v2 validators |
| Unrestricted file uploads | 🟠 High | URL-based photo field; validation layer |
| Session fixation possible | 🟠 High | JWT replaces server-side sessions |
| No rate limiting | 🟡 Medium | Redis-ready; add slowapi |
| Flat folder structure | 🟡 Medium | Layered modular architecture |

---

## Architecture

```
gym_fastapi/
├── app/
│   ├── api/
│   │   ├── routes/
│   │   │   ├── auth.py          # Login endpoints (user + admin)
│   │   │   ├── users.py         # Member registration, profile, bookings
│   │   │   ├── admin.py         # Admin profile, dashboard, user management
│   │   │   ├── categories.py    # Category CRUD
│   │   │   ├── packages.py      # PackageType + Package CRUD
│   │   │   └── bookings.py      # Booking list, payment recording, reports
│   │   ├── dependencies/
│   │   │   └── auth.py          # get_current_user / get_current_admin
│   │   └── router.py            # Central router (mounts all routes)
│   ├── auth/
│   │   └── jwt.py               # JWT encode/decode, bcrypt helpers
│   ├── config/
│   │   └── settings.py          # Pydantic-settings (reads .env)
│   ├── db/
│   │   └── session.py           # Async engine, session factory, get_db
│   ├── middleware/
│   │   └── exception_handlers.py
│   ├── models/
│   │   └── models.py            # All SQLAlchemy ORM models
│   ├── schemas/
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── admin.py
│   │   ├── package.py
│   │   ├── booking.py
│   │   └── common.py            # APIResponse, PaginatedResponse
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── admin_service.py
│   │   ├── category_service.py
│   │   ├── package_service.py
│   │   └── booking_service.py
│   ├── tests/
│   │   └── test_api.py
│   └── main.py
├── alembic/
│   ├── versions/
│   └── env.py
├── scripts/
│   └── seed.py
├── .env.example
├── alembic.ini
├── docker-compose.yml
├── Dockerfile
└── requirements.txt
```

### Database Schema (ERD)

```
admins
  id, name, email (unique), mobile, hashed_password, is_active, created_at, updated_at

users
  id, first_name, last_name, email (unique), mobile (unique), state, city,
  address, hashed_password, is_active, created_at, updated_at

categories
  id, name (unique), created_at

package_types
  id, name, category_id → categories.id, created_at

packages
  id, title, category_id → categories.id, package_type_id → package_types.id,
  duration, price, photo_url, description, is_active, created_at, updated_at

bookings
  id, user_id → users.id, package_id → packages.id,
  payment_status (NULL | Partial Payment | Full Payment),
  booking_date, created_at

payments
  id, booking_id → bookings.id, payment_type, amount, payment_date
```

---

## API Reference

All endpoints are prefixed with `/api/v1`.  
Interactive docs available at `http://localhost:8000/docs`.

### Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/login` | Public | Member login → JWT |
| POST | `/auth/admin/login` | Public | Admin login → JWT |
| POST | `/auth/refresh` | Public | Refresh access token |

### Users (Members)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/users/register` | Public | New member registration |
| GET | `/users/me` | User | Get own profile |
| PUT | `/users/me` | User | Update own profile |
| POST | `/users/me/change-password` | User | Change password |
| GET | `/users/me/bookings` | User | Paginated booking history |
| POST | `/users/me/bookings` | User | Create new booking |
| GET | `/users/me/bookings/{id}` | User | Single booking detail |

### Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/me` | Admin | Admin profile |
| PUT | `/admin/me` | Admin | Update admin profile |
| POST | `/admin/me/change-password` | Admin | Change admin password |
| GET | `/admin/dashboard` | Admin | Dashboard stats |
| GET | `/admin/users` | Admin | List all members (search + paginate) |
| GET | `/admin/users/{id}` | Admin | Get member detail |
| POST | `/admin/users/{id}/toggle-status` | Admin | Enable/disable member |

### Categories

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/categories` | Public | List all categories |
| GET | `/categories/{id}` | Public | Get category |
| POST | `/categories` | Admin | Create category |
| PUT | `/categories/{id}` | Admin | Update category |
| DELETE | `/categories/{id}` | Admin | Delete category |

### Packages

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/package-types` | Public | List package types |
| POST | `/package-types` | Admin | Create package type |
| DELETE | `/package-types/{id}` | Admin | Delete package type |
| GET | `/packages` | Public | List packages (filter by category) |
| GET | `/packages/{id}` | Public | Package detail |
| POST | `/packages` | Admin | Create package |
| PUT | `/packages/{id}` | Admin | Update package |
| DELETE | `/packages/{id}` | Admin | Delete package |

### Bookings (Admin)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/bookings` | Admin | List bookings (filter: new/partial/full/all) |
| GET | `/bookings/{id}` | Admin | Booking detail with payment history |
| POST | `/bookings/{id}/payments` | Admin | Record partial or full payment |
| GET | `/bookings/reports/bookings` | Admin | Date-range booking report |
| GET | `/bookings/reports/registrations` | Admin | Date-range registration report |

---

## Setup & Installation

### Prerequisites

- Python 3.12+
- PostgreSQL 15+
- (Optional) Redis 7+

### Steps

```bash
# 1. Clone and enter the project
cd gym_fastapi

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT_SECRET_KEY, etc.

# 5. Run database migrations
alembic upgrade head

# 6. Seed initial data (admin account + sample packages)
python -m scripts.seed

# 7. Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Default admin credentials after seeding:
- **Email**: `admin@gym.com`
- **Password**: `Admin@1234`

Visit `http://localhost:8000/docs` for the interactive Swagger UI.

---

## Docker Deployment

```bash
# Copy and edit environment file
cp .env.example .env

# Build and start all services (PostgreSQL + Redis + API)
docker compose up --build -d

# Run migrations inside the container
docker compose exec api alembic upgrade head

# Seed the database
docker compose exec api python -m scripts.seed
```

Services:
| Service | Port |
|---------|------|
| FastAPI | 8000 |
| PostgreSQL | 5432 |
| Redis | 6379 |

---

## Database Migrations

```bash
# Create a new migration after changing models
alembic revision --autogenerate -m "describe your change"

# Apply all pending migrations
alembic upgrade head

# Rollback one step
alembic downgrade -1

# View migration history
alembic history --verbose
```

---

## Testing

```bash
# Install test deps (already in requirements.txt)
pip install pytest pytest-asyncio httpx aiosqlite

# Run all tests
pytest app/tests/ -v

# Run with coverage
pytest app/tests/ -v --cov=app --cov-report=term-missing
```

Tests use an in-memory SQLite database — no external services needed.

---

## Security Improvements

| Area | Legacy PHP | This FastAPI Backend |
|------|-----------|----------------------|
| Passwords | MD5 (broken) | bcrypt (cost factor 12) |
| Authentication | PHP `$_SESSION` | Stateless JWT (HS256) |
| Authorization | Manual `if (!isset($_SESSION))` | Dependency-injected guards |
| SQL | String concatenation | SQLAlchemy ORM (parameterized) |
| Input validation | None | Pydantic v2 (field-level validators) |
| Credentials | Hardcoded in config.php | `.env` file + pydantic-settings |
| Error responses | Raw PHP errors leaked to client | Structured JSON, no stack traces |
| CORS | PHP headers manually set | FastAPI CORSMiddleware |

---

## Engineering Decisions

**Why async SQLAlchemy?**  
FastAPI is built on asyncio. Using `asyncpg` + async SQLAlchemy means database I/O
never blocks the event loop, enabling high concurrency with a single process.

**Why separate services from routes?**  
Routes are thin HTTP adapters. All business logic lives in service classes,
making it testable without HTTP and reusable across different transports.

**Why `PaginatedResponse` / `APIResponse` wrappers?**  
Consistent envelope makes frontend integration predictable and allows adding
metadata (cursors, warnings, request IDs) without breaking API contracts.

**Why keep PaymentTypeEnum on both Booking and Payment?**  
`Booking.payment_status` is a denormalized summary for fast filtering (new/partial/full
dashboard counts). `Payment.payment_type` records what each individual transaction was.
This mirrors the legacy system's intent while making queries O(1) for status filtering.
