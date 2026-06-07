# 🏋️ IronCore — Gym Management System

A production-ready, full-stack gym management platform.
**FastAPI backend** + **React frontend** — fully containerised with Docker.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Zustand, React Hook Form, Recharts |
| **Backend** | FastAPI, SQLAlchemy (async), Alembic, Pydantic v2, PyJWT, pwdlib |
| **Database** | PostgreSQL 16 |
| **Cache** | Redis 7 |
| **Server** | Uvicorn (ASGI), Nginx (reverse proxy + SPA host) |
| **Container** | Docker, Docker Compose |

---

## Project Structure

```
ironcore_gym/
│
├── backend/                        FastAPI application
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/             One file per module
│   │   │   │   ├── auth.py
│   │   │   │   ├── users.py
│   │   │   │   ├── admin.py
│   │   │   │   ├── categories.py
│   │   │   │   ├── packages.py
│   │   │   │   └── bookings.py
│   │   │   ├── dependencies/
│   │   │   │   └── auth.py         JWT guards
│   │   │   └── router.py           Central router
│   │   ├── auth/
│   │   │   └── jwt.py              PyJWT + pwdlib/bcrypt
│   │   ├── config/
│   │   │   └── settings.py         Pydantic-settings (.env)
│   │   ├── db/
│   │   │   └── session.py          Async SQLAlchemy engine
│   │   ├── middleware/
│   │   │   └── exception_handlers.py
│   │   ├── models/
│   │   │   └── models.py           All ORM models
│   │   ├── schemas/                Pydantic request/response
│   │   ├── services/               All business logic
│   │   └── tests/
│   │       └── test_api.py         16 integration tests
│   ├── alembic/                    DB migrations
│   ├── scripts/
│   │   └── seed.py                 Admin + sample data seeder
│   ├── Dockerfile
│   ├── alembic.ini
│   ├── pytest.ini
│   └── requirements.txt
│
├── frontend/                       React application
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.js           Axios + JWT interceptors + auto-refresh
│   │   │   └── endpoints.js        All API calls mapped by module
│   │   ├── components/
│   │   │   ├── layout/             Sidebar, Topbar, AdminLayout
│   │   │   └── ui/                 Button, Input, Modal, Table,
│   │   │                           Pagination, Skeleton, StatCard…
│   │   ├── context/
│   │   │   └── authStore.js        Zustand store (persisted JWT)
│   │   ├── hooks/
│   │   │   └── useApi.js           useApi() + useMutation() hooks
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   └── LoginPage.jsx
│   │   │   └── admin/
│   │   │       ├── DashboardPage.jsx
│   │   │       ├── MembersPage.jsx
│   │   │       ├── CategoriesPage.jsx
│   │   │       ├── PackagesPage.jsx
│   │   │       ├── BookingsPage.jsx
│   │   │       ├── PaymentsPage.jsx
│   │   │       └── ReportsPage.jsx
│   │   ├── routes/
│   │   │   └── ProtectedRoute.jsx
│   │   └── utils/
│   │       └── helpers.js
│   ├── Dockerfile                  Multi-stage: Node build → Nginx serve
│   ├── nginx.conf                  SPA routing + /api reverse proxy
│   └── package.json
│
├── docker-compose.yml              Full stack orchestration
├── Makefile                        Developer shortcuts
├── .env.example                    Environment template
└── .gitignore
```

---

## Quick Start — Docker (Recommended)

### Prerequisites
- Docker Desktop (or Docker Engine + Compose)

### One-command boot
```bash
# 1. Clone and enter project
cd ironcore_gym

# 2. Create environment file
make setup
# OR manually: cp .env.example .env

# 3. IMPORTANT: Edit .env and change the secret keys
#    SECRET_KEY and JWT_SECRET_KEY must be at least 32 characters
nano .env   # or open in any editor

# 4. Build + start + migrate + seed — all in one command
make init
```

After `make init` completes (~60 seconds):

| URL | Purpose |
|---|---|
| `http://localhost` | Frontend (React app) |
| `http://localhost/docs` | Swagger UI (via Nginx proxy) |
| `http://localhost:8000/docs` | Swagger UI (direct) |
| `http://localhost:8000/health` | Health check |

**Default admin credentials:**
```
Email:    admin@gym.com
Password: Admin@1234
```

---

## Quick Start — Local Development (No Docker)

### Backend

```bash
# 1. Create and activate virtual environment
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp ../.env.example .env
# Edit .env — set DATABASE_URL to your local PostgreSQL

# 4. Run migrations
alembic upgrade head

# 5. Seed database
python -m scripts.seed

# 6. Start backend
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000/docs
```

### Frontend

```bash
# In a separate terminal
cd frontend

# 1. Install dependencies
npm install

# 2. Configure environment
cp ../.env.example .env
# VITE_API_BASE_URL=http://localhost:8000  ← already correct for local dev

# 3. Start dev server
npm run dev
# → http://localhost:5173
```

---

## Make Commands

```bash
make help            # Show all available commands
make setup           # Copy .env.example → .env
make init            # Full first-time setup (build + up + migrate + seed)
make build           # Rebuild all Docker images
make up              # Start all containers (detached)
make down            # Stop all containers
make restart         # Restart all containers
make logs            # Tail logs from all services
make logs-api        # Tail only backend logs
make migrate         # Run pending Alembic migrations
make seed            # Seed admin + sample data
make test            # Run backend test suite (16 tests)
make dev-backend     # Start backend locally (hot reload)
make dev-frontend    # Start frontend Vite dev server
make migration       # Create a new Alembic migration (prompts for message)
make rollback        # Roll back one migration
make clean           # Remove all containers, volumes, images
```

---

## API Reference

All endpoints prefixed with `/api/v1`. Full interactive docs at `/docs`.

### Auth
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/login` | Public | Member login |
| POST | `/auth/admin/login` | Public | Admin login |
| POST | `/auth/refresh` | Public | Refresh JWT |

### Admin
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/admin/me` | Admin | Get own profile |
| PUT | `/admin/me` | Admin | Update profile |
| POST | `/admin/me/change-password` | Admin | Change password |
| GET | `/admin/dashboard` | Admin | Dashboard stats |
| GET | `/admin/users` | Admin | List members (search, paginate) |
| GET | `/admin/users/{id}` | Admin | Member detail |
| POST | `/admin/users/{id}/toggle-status` | Admin | Enable/disable member |

### Members
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/users/register` | Public | Register new member |
| GET | `/users/me` | User | Own profile |
| PUT | `/users/me` | User | Update profile |
| POST | `/users/me/change-password` | User | Change password |
| GET | `/users/me/bookings` | User | Own booking history |
| POST | `/users/me/bookings` | User | Create booking |
| GET | `/users/me/bookings/{id}` | User | Booking detail |

### Categories
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/categories` | Public | List categories |
| GET | `/categories/{id}` | Public | Get category |
| POST | `/categories` | Admin | Create |
| PUT | `/categories/{id}` | Admin | Update |
| DELETE | `/categories/{id}` | Admin | Delete |

### Packages
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/package-types` | Public | List package types |
| POST | `/package-types` | Admin | Create type |
| DELETE | `/package-types/{id}` | Admin | Delete type |
| GET | `/packages` | Public | List packages |
| GET | `/packages/{id}` | Public | Package detail |
| POST | `/packages` | Admin | Create package |
| PUT | `/packages/{id}` | Admin | Update package |
| DELETE | `/packages/{id}` | Admin | Delete package |

### Bookings & Payments
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/bookings` | Admin | List (filter by status) |
| GET | `/bookings/{id}` | Admin | Booking detail + payments |
| POST | `/bookings/{id}/payments` | Admin | Record payment |
| GET | `/bookings/reports/bookings` | Admin | Date-range report |
| GET | `/bookings/reports/registrations` | Admin | Date-range report |

---

## Database Schema

```
admins         id, name, email*, mobile, hashed_password, is_active
users          id, first_name, last_name, email*, mobile*, state,
               city, address, hashed_password, is_active
categories     id, name*
package_types  id, name, category_id → categories
packages       id, title, category_id, package_type_id, duration,
               price, photo_url, description, is_active
bookings       id, user_id → users, package_id → packages,
               payment_status (NULL|Partial|Full), booking_date
payments       id, booking_id → bookings, payment_type, amount, payment_date

* = unique index
```

---

## Frontend Pages

| Page | Route | Features |
|---|---|---|
| Login | `/login` | Form validation, show/hide password, JWT storage |
| Dashboard | `/admin/dashboard` | 7 live stats, payment distribution pie chart |
| Members | `/admin/members` | Search, paginate, toggle status, add member modal |
| Categories | `/admin/categories` | Full CRUD with modals |
| Plans | `/admin/packages` | Full CRUD, category filter, price formatting |
| Bookings | `/admin/bookings` | Status tabs, search, detail modal with payment history |
| Payments | `/admin/payments` | Process partial/full payments, live balance |
| Reports | `/admin/reports` | Date range picker, bar chart, export-ready table |

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | App secret (min 32 chars) | — |
| `JWT_SECRET_KEY` | JWT signing key (min 32 chars) | — |
| `JWT_ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token TTL | `60` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token TTL | `7` |
| `DATABASE_URL` | Async PostgreSQL DSN | — |
| `POSTGRES_USER` | DB username | `gym_user` |
| `POSTGRES_PASSWORD` | DB password | `gym_pass` |
| `POSTGRES_DB` | Database name | `gymdb` |
| `REDIS_URL` | Redis connection string | `redis://redis:6379/0` |
| `ALLOWED_ORIGINS` | CORS origins (comma-separated) | — |
| `VITE_API_BASE_URL` | Frontend API base (local dev only) | `http://localhost:8000` |

---

## Security

| Concern | Implementation |
|---|---|
| Passwords | bcrypt via `pwdlib` |
| Tokens | Short-lived JWT (60 min) + refresh tokens (7 days) |
| SQL injection | SQLAlchemy ORM — zero raw SQL |
| Input validation | Pydantic v2 on every request body |
| CORS | Configurable origin whitelist |
| Auth guards | FastAPI `Depends()` — every protected route |
| Secrets | `.env` file — never in source code |

---

## Running Tests

```bash
# Docker
docker compose exec api python -m pytest app/tests/ -v

# Local
cd backend
python -m pytest app/tests/ -v

# With coverage report
python -m pytest app/tests/ -v --cov=app --cov-report=term-missing
```

16 tests covering: health, registration, duplicate rejection, login (user + admin),
wrong password, profile, dashboard, category CRUD with role enforcement,
booking creation, partial payment, full payment, double-payment rejection,
cross-user booking access control.
