#!/usr/bin/env bash
# =============================================================================
# migrate.sh — Run Prisma db push for all 4 services against the K8s databases.
#
# Run this once after a fresh deployment, and again any time a Prisma schema
# changes.  It port-forwards to each database temporarily, runs db push
# from the local workspace, then cleans up.
#
# Usage:
#   ./k8s/scripts/migrate.sh
#
# Prerequisites:
#   pnpm installed  (pnpm install already run in repo root)
#   Services deployed and databases running in the reachforge namespace
# =============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PIDS=()

cleanup() {
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT

cd "$REPO_ROOT"

echo "Starting port-forwards to K8s databases..."

kubectl port-forward -n reachforge svc/prospect-db  25432:5432 >/dev/null 2>&1 & PIDS+=($!)
kubectl port-forward -n reachforge svc/campaign-db  25433:5432 >/dev/null 2>&1 & PIDS+=($!)
kubectl port-forward -n reachforge svc/template-db  25434:5432 >/dev/null 2>&1 & PIDS+=($!)
kubectl port-forward -n reachforge svc/outreach-db  25435:5432 >/dev/null 2>&1 & PIDS+=($!)

sleep 3

echo ""
echo "Running migrations..."
echo ""

PROSPECT_DATABASE_URL="postgresql://prospect_user:prospect_pass@localhost:25432/prospect_db?schema=public" \
  pnpm --filter @reachforge/prospect-service db:push --skip-generate 2>&1 | grep -E "(sync|error|Error|schema)" | head -3
echo "  prospect-db ✓"

CAMPAIGN_DATABASE_URL="postgresql://campaign_user:campaign_pass@localhost:25433/campaign_db?schema=public" \
  pnpm --filter @reachforge/campaign-service db:push --skip-generate 2>&1 | grep -E "(sync|error|Error|schema)" | head -3
echo "  campaign-db ✓"

TEMPLATE_DATABASE_URL="postgresql://template_user:template_pass@localhost:25434/template_db?schema=public" \
  pnpm --filter @reachforge/template-service db:push --skip-generate 2>&1 | grep -E "(sync|error|Error|schema)" | head -3
echo "  template-db ✓"

OUTREACH_DATABASE_URL="postgresql://outreach_user:outreach_pass@localhost:25435/outreach_db?schema=public" \
  pnpm --filter @reachforge/outreach-service db:push --skip-generate 2>&1 | grep -E "(sync|error|Error|schema)" | head -3
echo "  outreach-db ✓"

echo ""
echo "All migrations complete."
