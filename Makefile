# ═══════════════════════════════════════════════════════════════
#  IronCore Gym — Makefile
#  Usage: make <target>
# ═══════════════════════════════════════════════════════════════

.PHONY: help setup build up down restart logs seed migrate test \
        dev-backend dev-frontend lint clean

# ── Default: show help ─────────────────────────────────────────
help:
	@echo ""
	@echo "  IronCore Gym Management — Available Commands"
	@echo "  ─────────────────────────────────────────────"
	@echo "  make setup          Copy .env.example → .env"
	@echo "  make build          Build all Docker images"
	@echo "  make up             Start all services (detached)"
	@echo "  make down           Stop all services"
	@echo "  make restart        Restart all services"
	@echo "  make logs           Tail logs from all services"
	@echo "  make migrate        Run Alembic migrations"
	@echo "  make seed           Seed DB with admin + sample data"
	@echo "  make test           Run backend test suite"
	@echo "  make dev-backend    Start backend locally (no Docker)"
	@echo "  make dev-frontend   Start frontend dev server"
	@echo "  make clean          Remove containers, volumes, images"
	@echo ""

# ── First-time setup ──────────────────────────────────────────
setup:
	@if [ ! -f .env ]; then cp .env.example .env; echo "✅  .env created — edit it before continuing"; else echo "ℹ️   .env already exists"; fi

# ── Docker operations ─────────────────────────────────────────
build:
	docker compose build --no-cache

up:
	docker compose up -d
	@echo ""
	@echo "  ✅  All services started"
	@echo "  Frontend  → http://localhost"
	@echo "  API Docs  → http://localhost/docs"
	@echo "  Direct API→ http://localhost:8000/docs"
	@echo ""

down:
	docker compose down

restart:
	docker compose restart

logs:
	docker compose logs -f --tail=100

logs-api:
	docker compose logs -f api

logs-web:
	docker compose logs -f web

# ── Database ──────────────────────────────────────────────────
migrate:
	docker compose exec api alembic upgrade head

seed:
	docker compose exec api python -m scripts.seed

migrate-local:
	cd backend && alembic upgrade head

seed-local:
	cd backend && python -m scripts.seed

# ── First-time full boot (build + up + migrate + seed) ────────
init: build
	docker compose up -d
	@echo "Waiting for services to be healthy…"
	@sleep 15
	docker compose exec api alembic upgrade head
	docker compose exec api python -m scripts.seed
	@echo ""
	@echo "  🏋️  IronCore is ready!"
	@echo "  Frontend  → http://localhost"
	@echo "  Admin     → admin@gym.com / Admin@1234"
	@echo ""

# ── Testing ───────────────────────────────────────────────────
test:
	cd backend && python -m pytest app/tests/ -v

test-watch:
	cd backend && python -m pytest app/tests/ -v -f

# ── Local development (without Docker) ───────────────────────
dev-backend:
	@echo "Starting FastAPI backend on :8000"
	cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

dev-frontend:
	@echo "Starting Vite dev server on :5173"
	cd frontend && npm run dev

# ── Cleanup ───────────────────────────────────────────────────
clean:
	docker compose down -v --rmi local
	@echo "Containers, volumes, and local images removed"

# ── Alembic helpers ───────────────────────────────────────────
migration:
	@read -p "Migration message: " msg; \
	docker compose exec api alembic revision --autogenerate -m "$$msg"

rollback:
	docker compose exec api alembic downgrade -1
