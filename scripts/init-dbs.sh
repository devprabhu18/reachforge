#!/usr/bin/env bash
# scripts/init-dbs.sh
# Run after `docker compose up -d` to push Prisma schemas to each database.
# Usage: ./scripts/init-dbs.sh
set -euo pipefail

echo "==> Pushing Prisma schema: prospect-service"
pnpm --filter @reachforge/prospect-service db:generate
pnpm --filter @reachforge/prospect-service db:push

echo "==> Pushing Prisma schema: campaign-service"
pnpm --filter @reachforge/campaign-service db:generate
pnpm --filter @reachforge/campaign-service db:push

echo "==> Pushing Prisma schema: template-service"
pnpm --filter @reachforge/template-service db:generate
pnpm --filter @reachforge/template-service db:push

echo "==> Pushing Prisma schema: outreach-service"
pnpm --filter @reachforge/outreach-service db:generate
pnpm --filter @reachforge/outreach-service db:push

echo "==> All databases initialised."
