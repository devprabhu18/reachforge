#!/usr/bin/env bash
# =============================================================================
# ReachForge — One-shot setup for a fresh machine (docker-compose path)
# Usage: ./scripts/start.sh
# Prerequisites: Docker Desktop running, Node.js 20+, pnpm installed
# =============================================================================
set -euo pipefail

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
ok()   { echo -e "${GREEN}  ✓ $*${NC}"; }
warn() { echo -e "${YELLOW}  ! $*${NC}"; }
step() { echo -e "\n${YELLOW}▶ $*${NC}"; }

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# ── 1. Check prerequisites ────────────────────────────────────────────────────
step "Checking prerequisites"
command -v docker  >/dev/null || { echo -e "${RED}Docker not found. Install Docker Desktop first.${NC}"; exit 1; }
command -v node    >/dev/null || { echo -e "${RED}Node.js not found. Install from nodejs.org${NC}"; exit 1; }
command -v pnpm    >/dev/null || { echo -e "${RED}pnpm not found. Run: npm install -g pnpm${NC}"; exit 1; }
docker info >/dev/null 2>&1   || { echo -e "${RED}Docker daemon not running. Open Docker Desktop.${NC}"; exit 1; }
ok "All prerequisites met"

# ── 2. Install JS dependencies ────────────────────────────────────────────────
step "Installing dependencies (pnpm install)"
pnpm install --frozen-lockfile
ok "Dependencies installed"

# ── 3. Start infrastructure + services ───────────────────────────────────────
step "Pulling images and starting services"
docker compose pull --quiet
docker compose up -d
ok "Containers started"

# ── 4. Wait for databases ─────────────────────────────────────────────────────
step "Waiting for databases to be ready..."
for db_port in 5432 5433 5434 5435; do
  until docker compose exec -T prospect-db pg_isready -q 2>/dev/null || \
        nc -z localhost "$db_port" 2>/dev/null; do
    sleep 2
  done
done
sleep 5   # extra buffer for postgres init
ok "Databases ready"

# ── 5. Run Prisma migrations ──────────────────────────────────────────────────
step "Running database migrations"

PROSPECT_DATABASE_URL="postgresql://prospect_user:prospect_pass@localhost:5432/prospect_db" \
  pnpm --filter @reachforge/prospect-service exec prisma db push --skip-generate --accept-data-loss
ok "prospect-service migrated"

CAMPAIGN_DATABASE_URL="postgresql://campaign_user:campaign_pass@localhost:5433/campaign_db" \
  pnpm --filter @reachforge/campaign-service exec prisma db push --skip-generate --accept-data-loss
ok "campaign-service migrated"

TEMPLATE_DATABASE_URL="postgresql://template_user:template_pass@localhost:5434/template_db" \
  pnpm --filter @reachforge/template-service exec prisma db push --skip-generate --accept-data-loss
ok "template-service migrated"

OUTREACH_DATABASE_URL="postgresql://outreach_user:outreach_pass@localhost:5435/outreach_db" \
  pnpm --filter @reachforge/outreach-service exec prisma db push --skip-generate --accept-data-loss
ok "outreach-service migrated"

# ── 6. Seed data ──────────────────────────────────────────────────────────────
step "Seeding demo data"
bash "$ROOT/scripts/seed.sh" http://localhost:8080
ok "Demo data seeded"

echo ""
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo -e "${GREEN}  ReachForge is ready!${NC}"
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo ""
echo "  Backend API:    http://localhost:8080"
echo "  Mailpit:        http://localhost:8025"
echo ""
echo "  Now start the frontend:"
echo "    pnpm --filter @reachforge/web dev"
echo ""
echo "  Then open: http://localhost:3000"
echo ""
