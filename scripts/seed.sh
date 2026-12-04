#!/usr/bin/env bash
# =============================================================================
# ReachForge — Seed Script
# Creates templates, prospects, and campaigns via the API gateway.
# Run AFTER `docker compose up --build` or the K8s stack is fully up.
# Usage: ./scripts/seed.sh [BASE_URL]
#        BASE_URL defaults to http://localhost:8080
# =============================================================================

set -euo pipefail

BASE="${1:-http://localhost:8080}"
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

ok()   { echo -e "${GREEN}  ✓ $*${NC}"; }
warn() { echo -e "${YELLOW}  ! $*${NC}"; }
fail() { echo -e "${RED}  ✗ $*${NC}"; exit 1; }

json_post() {
  local url="$1" body="$2"
  curl -sf -X POST "${url}" \
    -H 'Content-Type: application/json' \
    -d "${body}"
}

echo ""
echo "============================================="
echo "  ReachForge Seed — $(date '+%Y-%m-%d %H:%M')"
echo "  Gateway: ${BASE}"
echo "============================================="
echo ""

# ---------------------------------------------------------------------------
# 0. Wait for gateway to be reachable
# ---------------------------------------------------------------------------
echo "0. Waiting for gateway..."
for i in $(seq 1 20); do
  if curl -sf "${BASE}/health" > /dev/null 2>&1; then
    ok "Gateway is up"
    break
  fi
  if [ "$i" -eq 20 ]; then fail "Gateway not reachable after 20s — is docker compose up?"; fi
  sleep 1
done

# ---------------------------------------------------------------------------
# 1. Create Templates
# ---------------------------------------------------------------------------
echo ""
echo "1. Creating templates..."

T1=$(json_post "${BASE}/api/v1/templates/" '{
  "name": "Welcome to ReachForge",
  "subject": "Hi {{firstName}}, welcome aboard!",
  "body": "Hi {{firstName}},\n\nWelcome to ReachForge! We help sales teams automate personalised outreach at scale.\n\nWould you be open to a quick 15-minute call this week?\n\nBest,\nThe ReachForge Team"
}')
T1_ID=$(echo "$T1" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
ok "Template 1 created — id: ${T1_ID} (Welcome)"

T2=$(json_post "${BASE}/api/v1/templates/" '{
  "name": "Product Demo Invite",
  "subject": "{{firstName}}, see ReachForge in action",
  "body": "Hi {{firstName}},\n\nI noticed {{company}} is scaling its sales team. ReachForge can help your reps send 10× more personalised emails without losing quality.\n\nI would love to show you a 20-minute demo — are you free Thursday at 3pm?\n\nCheers,\nSales Team @ ReachForge"
}')
T2_ID=$(echo "$T2" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
ok "Template 2 created — id: ${T2_ID} (Demo Invite)"

T3=$(json_post "${BASE}/api/v1/templates/" '{
  "name": "Follow-up — No Reply",
  "subject": "Following up, {{firstName}}",
  "body": "Hi {{firstName}},\n\nJust bumping this to the top of your inbox. Happy to answer any questions about ReachForge.\n\nWould a quick call work for you this week?\n\nBest,\nReachForge Team"
}')
T3_ID=$(echo "$T3" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
ok "Template 3 created — id: ${T3_ID} (Follow-up)"

# ---------------------------------------------------------------------------
# 2. Create Prospects
# ---------------------------------------------------------------------------
echo ""
echo "2. Creating prospects..."

create_prospect() {
  local data="$1" label="$2"
  local result id
  result=$(json_post "${BASE}/api/v1/prospects/" "$data")
  id=$(echo "$result" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
  ok "Prospect created — ${label} (${id})" >&2
  echo "$id"
}

P1=$(create_prospect '{
  "email": "sarah.chen@techcorp.io",
  "firstName": "Sarah",
  "lastName": "Chen",
  "company": "TechCorp",
  "phone": "+1-415-555-0101",
  "source": "LinkedIn"
}' "Sarah Chen / TechCorp")

P2=$(create_prospect '{
  "email": "james.park@growthbase.com",
  "firstName": "James",
  "lastName": "Park",
  "company": "GrowthBase",
  "phone": "+1-650-555-0202",
  "source": "Conference"
}' "James Park / GrowthBase")

P3=$(create_prospect '{
  "email": "priya.nair@salesify.co",
  "firstName": "Priya",
  "lastName": "Nair",
  "company": "Salesify",
  "source": "Website"
}' "Priya Nair / Salesify")

P4=$(create_prospect '{
  "email": "marco.rossi@venturelab.eu",
  "firstName": "Marco",
  "lastName": "Rossi",
  "company": "VentureLab",
  "phone": "+39-02-555-0303",
  "source": "Cold Outreach"
}' "Marco Rossi / VentureLab")

P5=$(create_prospect '{
  "email": "aisha.johnson@scalex.ai",
  "firstName": "Aisha",
  "lastName": "Johnson",
  "company": "ScaleX AI",
  "source": "Referral"
}' "Aisha Johnson / ScaleX AI")

P6=$(create_prospect '{
  "email": "tom.bradley@revops.io",
  "firstName": "Tom",
  "lastName": "Bradley",
  "company": "RevOps",
  "phone": "+1-212-555-0404",
  "source": "LinkedIn"
}' "Tom Bradley / RevOps")

# ---------------------------------------------------------------------------
# 3. Update a couple of prospect statuses (makes the UI more interesting)
# ---------------------------------------------------------------------------
echo ""
echo "3. Setting prospect statuses..."

curl -sf -X PATCH "${BASE}/api/v1/prospects/${P1}" \
  -H 'Content-Type: application/json' \
  -d '{"status":"CONTACTED"}' > /dev/null
ok "Sarah Chen → CONTACTED"

curl -sf -X PATCH "${BASE}/api/v1/prospects/${P2}" \
  -H 'Content-Type: application/json' \
  -d '{"status":"QUALIFIED"}' > /dev/null
ok "James Park → QUALIFIED"

# ---------------------------------------------------------------------------
# 4. Create Campaigns
# ---------------------------------------------------------------------------
echo ""
echo "4. Creating campaigns..."

C1=$(json_post "${BASE}/api/v1/campaigns/" "{
  \"name\": \"Q4 Welcome Outreach\",
  \"templateId\": \"${T1_ID}\",
  \"prospectIds\": [\"${P1}\", \"${P2}\", \"${P3}\"]
}")
C1_ID=$(echo "$C1" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
ok "Campaign 1 created (DRAFT) — id: ${C1_ID} (3 prospects, Welcome template)"

C2=$(json_post "${BASE}/api/v1/campaigns/" "{
  \"name\": \"Demo Drive — Dec 2024\",
  \"templateId\": \"${T2_ID}\",
  \"prospectIds\": [\"${P4}\", \"${P5}\", \"${P6}\"]
}")
C2_ID=$(echo "$C2" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
ok "Campaign 2 created (DRAFT) — id: ${C2_ID} (3 prospects, Demo Invite template)"

C3=$(json_post "${BASE}/api/v1/campaigns/" "{
  \"name\": \"Follow-up Sequence\",
  \"templateId\": \"${T3_ID}\",
  \"prospectIds\": [\"${P1}\", \"${P4}\"]
}")
C3_ID=$(echo "$C3" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
ok "Campaign 3 created (DRAFT) — id: ${C3_ID} (2 prospects, Follow-up template)"

# ---------------------------------------------------------------------------
# 5. Launch Campaign 1 (proves the full pipeline works)
# ---------------------------------------------------------------------------
echo ""
echo "5. Launching 'Q4 Welcome Outreach'..."

LAUNCH=$(json_post "${BASE}/api/v1/campaigns/${C1_ID}/launch" '{
  "variables": {
    "firstName": "there"
  }
}')

CORR=$(echo "$LAUNCH" | python3 -c "import sys,json; d=json.load(sys.stdin)['data']; print(d.get('correlationId','?'))")
ok "Campaign launched — correlationId: ${CORR}"
warn "Emails are being processed by outreach-service asynchronously..."

# ---------------------------------------------------------------------------
# 6. Summary
# ---------------------------------------------------------------------------
echo ""
echo "============================================="
echo "  Seed complete!"
echo "============================================="
echo ""
echo "  Templates  : ${T1_ID}"
echo "               ${T2_ID}"
echo "               ${T3_ID}"
echo ""
echo "  Campaigns  : ${C1_ID}  ← launched (watch Outreach page)"
echo "               ${C2_ID}  ← DRAFT (launch from UI)"
echo "               ${C3_ID}  ← DRAFT"
echo ""
echo "  Open in browser:"
echo "    Frontend  → http://localhost:3000"
echo "    Mailpit   → http://localhost:8025   (see emails arrive)"
echo "    RabbitMQ  → http://localhost:15672  (guest/guest)"
echo ""
echo "  Wait ~5 seconds then check the Outreach page for 3 SENT records."
echo ""
