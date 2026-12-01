#!/usr/bin/env bash
# scripts/health-check.sh
# Verify all four service health endpoints are responding.
# Usage: ./scripts/health-check.sh
set -euo pipefail

SERVICES=(
  "prospect-service:http://localhost:3001/health"
  "campaign-service:http://localhost:3002/health"
  "template-service:http://localhost:3003/health"
  "outreach-service:http://localhost:3004/health"
)

ALL_OK=true

for entry in "${SERVICES[@]}"; do
  name="${entry%%:*}"
  url="${entry#*:}"
  status=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null || echo "000")
  if [ "$status" = "200" ]; then
    echo "✓  $name — $url → $status"
  else
    echo "✗  $name — $url → $status"
    ALL_OK=false
  fi
done

if $ALL_OK; then
  echo ""
  echo "All services healthy."
else
  echo ""
  echo "One or more services did not respond. Check logs: docker compose logs -f"
  exit 1
fi
