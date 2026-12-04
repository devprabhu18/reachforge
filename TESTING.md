# ReachForge — Run, Seed & Test Guide

> End-to-end steps: start the stack, populate data, test every feature, and run the demo scenarios.

---

## 1. Start Everything

### Option A — Docker Compose (fastest, recommended for dev/testing)

```bash
# From project root
docker compose up --build
```

Wait until you see all 4 services print `Server listening on port 300X`. Takes ~60–90 seconds on first build.

Ports available after startup:

| URL | What |
|---|---|
| http://localhost:3000 | Frontend (Next.js) — start `pnpm --filter @reachforge/web dev` separately |
| http://localhost:8080 | NGINX gateway (all API calls go here) |
| http://localhost:8025 | Mailpit — view sent emails |
| http://localhost:15672 | RabbitMQ management UI (guest / guest) |

> **Frontend note:** Docker Compose runs the backend only. In a second terminal:
> ```bash
> pnpm --filter @reachforge/web dev
> ```

### Option B — Kubernetes (Minikube)

```bash
# Start minikube if not running
minikube start

# Apply all manifests
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-secrets.yaml
kubectl apply -f k8s/02-configmap.yaml
kubectl apply -f k8s/03-nginx-configmap.yaml
kubectl apply -f k8s/infrastructure/
kubectl apply -f k8s/services/
kubectl apply -f k8s/gateway/

# Wait for all 12 pods
kubectl get pods -n reachforge -w

# Get the gateway URL
minikube service nginx -n reachforge --url
# → something like http://192.168.49.2:30080
```

Then seed with that URL:
```bash
./scripts/seed.sh http://192.168.49.2:30080
```

---

## 2. Run the Seed Script

```bash
./scripts/seed.sh
# or for K8s:
./scripts/seed.sh http://<minikube-url>
```

This creates:
- **3 Templates** — Welcome, Demo Invite, Follow-up
- **6 Prospects** — realistic names, companies, sources
- **3 Campaigns** — 2 DRAFT, 1 already launched
- Automatically launches Campaign 1 → emails flow to Mailpit

Expected output:
```
  ✓ Gateway is up
  ✓ Template 1 created — id: tmpl_xxx (Welcome)
  ✓ Template 2 created — id: tmpl_yyy (Demo Invite)
  ✓ Template 3 created — id: tmpl_zzz (Follow-up)
  ✓ Prospect created — Sarah Chen / TechCorp (...)
  ...
  ✓ Campaign launched — correlationId: corr_xxx
```

---

## 3. Test Each Page

### 3.1 Dashboard — http://localhost:3000

**What to check:**
- KPI row shows: 6 Prospects · 1 Active Campaign · 3 Templates · 3 Sent
- Recent Outreach list shows 3 rows with green SENT badges
- Recent Campaigns list shows Campaign 1 as ACTIVE
- Service Health grid shows 4 green "healthy" cards with latency numbers

> If KPIs show 0, wait 5 seconds and refresh — outreach-service processes async.

---

### 3.2 Prospects — http://localhost:3000/prospects

**What to check:**
1. Table shows all 6 prospects
2. Sarah Chen shows CONTACTED badge (purple), James Park shows QUALIFIED (green)
3. **Click a status badge** → dropdown appears → select a different status → badge updates instantly (PATCH call)
4. **Create a new prospect:**
   - Click "New Prospect"
   - Fill: firstName=`Demo`, lastName=`User`, email=`demo@test.com`, company=`Test Co`
   - Submit → new row appears at top immediately (optimistic update)

---

### 3.3 Templates — http://localhost:3000/templates

**What to check:**
1. All 3 templates listed
2. **Click any row** → expands to show Subject, Body preview, and template ID
3. **Create a new template:**
   - Name: `Q1 Reactivation`
   - Subject: `{{firstName}}, are you still interested?`
   - Body: `Hi {{firstName}}, checking in on our conversation about {{company}}.`
   - Submit → appears in table

---

### 3.4 Campaigns — http://localhost:3000/campaigns

**What to check:**
1. Campaign 1 shows ACTIVE badge (was just launched)
2. Campaigns 2 & 3 show DRAFT badges
3. **Launch Campaign 2 ("Demo Drive"):**
   - Click "Launch" button on that row
   - Confirm dialog appears inline → click "Yes, Launch"
   - Badge animates to LAUNCHING → then ACTIVE
   - Check Outreach page afterwards — 3 more SENT records appear
4. **Create a new campaign:**
   - Name: `Test Campaign`
   - Template: pick from dropdown (all 3 available)
   - Prospect IDs: paste any existing prospect ID from the Prospects page
   - Submit → DRAFT campaign created

---

### 3.5 Outreach — http://localhost:3000/outreach

**What to check:**
1. All 3 outreach records from Campaign 1 show SENT status
2. Each row shows: recipient email, subject (with firstName interpolated), timestamp
3. **Filter by status:** select SENT → list stays the same
4. **Filter by campaignId:** paste the Campaign 1 ID → shows only those 3 records
5. **Reset Filters** button clears all filters
6. **Refresh** button re-fetches live data

---

### 3.6 System Health — http://localhost:3000/system-health

**What to check:**
1. All 4 service cards show green border + "healthy" badge
2. Each card shows latency in ms (e.g., `12ms`)
3. Ready status shows ✓
4. Auto-refreshes every 30 seconds (watch the timestamp update)
5. Overall banner: "All services operational" in green

---

## 4. Verify Emails in Mailpit

Open **http://localhost:8025**

After running seed.sh (Campaign 1 launched with 3 prospects):
- You should see **3 emails** in the inbox
- From: `outreach@reachforge.local`
- To: `sarah.chen@techcorp.io`, `james.park@growthbase.com`, `priya.nair@salesify.co`
- Subject: `Hi there, welcome aboard!` (uses `firstName: "there"` from seed — or the actual names if the variables matched)
- Click any email to see the full rendered HTML body

> These emails **never reach Gmail**. Mailpit is a fake SMTP server that traps all outgoing email. This is intentional.

---

## 5. Circuit Breaker Demo

Demonstrates resilience: campaign-service uses a circuit breaker for gRPC calls to template-service.

### Docker Compose:

```bash
# 1. Stop template-service
docker compose stop template-service

# 2. Try to launch a campaign from the UI (Campaigns page → Launch)
#    OR use curl:
curl -X POST http://localhost:8080/api/v1/campaigns/<C2_ID>/launch \
  -H 'Content-Type: application/json' \
  -d '{"variables":{}}'

# Expected: campaign returns a response with fallback subject/body,
#           does NOT hang for 30s.

# 3. Check circuit breaker status:
curl http://localhost:8080/api/v1/campaigns/circuit-breaker/status
# → {"state":"OPEN", "failures": 3, "fallbacks": 1, ...}

# 4. Restart template-service
docker compose start template-service

# 5. Wait 10 seconds (reset timeout), then check status again:
curl http://localhost:8080/api/v1/campaigns/circuit-breaker/status
# → {"state":"CLOSED", ...}
```

### What to explain:
- **CLOSED** → all calls succeed, go through normally
- **OPEN** → breaker tripped, fallback returns immediately without calling template-service
- **HALF_OPEN** → one test call allowed after 10s reset timeout
- This prevents cascade failure — if template-service crashes, campaign-service still responds

---

## 6. Self-Healing Demo (Kubernetes only)

Demonstrates K8s automatically restarting crashed pods.

```bash
# 1. See 2 replicas running
kubectl get pods -n reachforge -l app=prospect-service
# → prospect-service-xxx-aaa   1/1 Running
# → prospect-service-xxx-bbb   1/1 Running

# 2. Delete one pod (simulates a crash)
kubectl delete pod <prospect-service-xxx-aaa> -n reachforge

# 3. Watch K8s recreate it immediately
kubectl get pods -n reachforge -l app=prospect-service -w
# → Within ~20 seconds, a new pod appears and reaches Running state

# 4. While this is happening, the API still works (other replica handles traffic):
curl http://<gateway>/api/v1/prospects/
# → Returns data normally — zero downtime
```

### What to explain:
- ReplicaSet ensures 2 replicas always
- Liveness probe (`GET /health`) kills pods that stop responding
- Readiness probe (`GET /ready`) removes pods from load balancer during startup
- Zero-downtime during the restart because the other replica is healthy

---

## 7. Quick Curl Reference

```bash
BASE=http://localhost:8080

# Health check
curl $BASE/health

# List all prospects
curl $BASE/api/v1/prospects/

# Create a prospect
curl -X POST $BASE/api/v1/prospects/ \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@demo.com","firstName":"Test","lastName":"User","company":"Demo Co"}'

# List templates
curl $BASE/api/v1/templates/

# List campaigns
curl $BASE/api/v1/campaigns/

# Launch a campaign
curl -X POST $BASE/api/v1/campaigns/<ID>/launch \
  -H 'Content-Type: application/json' \
  -d '{"variables":{}}'

# List outreach (filter by status)
curl "$BASE/api/v1/outreach/?status=SENT"

# Circuit breaker stats
curl $BASE/api/v1/campaigns/circuit-breaker/status

# Service health via gateway
curl $BASE/health/prospects
curl $BASE/health/campaigns
curl $BASE/health/templates
curl $BASE/health/outreach

# Service readiness via gateway
curl $BASE/ready/prospects
```

---

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Seed script fails: "Gateway not reachable" | `docker compose up --build` not finished yet, wait longer |
| Frontend shows blank / fetch errors | Check NGINX is up: `curl http://localhost:8080/health` |
| Outreach page shows no SENT records after launch | Wait 5–10s for RabbitMQ consumer to process; click Refresh |
| Circuit breaker stays OPEN | Wait 10s for reset timeout, or restart template-service |
| K8s pods in CrashLoopBackOff | `kubectl logs <pod> -n reachforge` to see why |
| Mailpit shows no emails | Check outreach-service logs: `docker compose logs outreach-service` |
| `python3` not found in seed.sh | Install python3 or replace with `jq`: `jq -r '.data.id'` |
