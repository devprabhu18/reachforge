# Campaign Service

Owns campaign lifecycle management within ReachForge.  
Manages campaign creation, prospect association, status transitions, and coordinates with Template Service via gRPC to render templates on launch.

## Ports

| Protocol | Port | Purpose |
|---|---|---|
| HTTP (REST) | `3002` | Campaign CRUD + health |

Docker network name: `campaign-service:3002`

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `CAMPAIGN_SERVICE_PORT` | `3002` | HTTP listening port |
| `CAMPAIGN_DATABASE_URL` | — | PostgreSQL connection string for `campaign_db` |
| `TEMPLATE_SERVICE_HOST` | `localhost` | Hostname of Template Service gRPC server |
| `TEMPLATE_GRPC_PORT` | `50051` | gRPC port of Template Service |
| `CB_TIMEOUT_MS` | `2000` | Circuit breaker: gRPC call timeout |
| `CB_ERROR_THRESHOLD_PERCENTAGE` | `50` | Circuit breaker: error % that trips the breaker |
| `CB_VOLUME_THRESHOLD` | `3` | Circuit breaker: min requests before tripping |
| `CB_RESET_TIMEOUT_MS` | `10000` | Circuit breaker: time before retrying (OPEN → HALF_OPEN) |
| `NODE_ENV` | `development` | Runtime environment |
| `LOG_LEVEL` | `info` | Log verbosity |

## Campaign statuses

| Status | Meaning |
|---|---|
| `DRAFT` | Newly created, not yet launched |
| `LAUNCHING` | Launch in progress (gRPC call to Template Service underway) |
| `ACTIVE` | Successfully launched — template rendered |
| `COMPLETED` | Campaign finished |
| `FAILED` | Launch failed (gRPC error or unexpected failure) |

## REST endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness check |
| `GET` | `/ready` | Readiness check (includes DB ping) |
| `POST` | `/api/v1/campaigns` | Create a campaign |
| `GET` | `/api/v1/campaigns` | List all campaigns |
| `GET` | `/api/v1/campaigns/:id` | Get one campaign |
| `PATCH` | `/api/v1/campaigns/:id` | Update a campaign |
| `POST` | `/api/v1/campaigns/:id/launch` | Launch a campaign (triggers gRPC render) |
| `GET` | `/api/v1/campaigns/circuit-breaker/status` | Inspect circuit breaker state |

---

### Create campaign

```bash
curl -X POST http://localhost:3002/api/v1/campaigns \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Q1 Outreach",
    "templateId": "clxxxxxx",
    "prospectIds": ["prospect-1", "prospect-2"]
  }'
```

**Response `201`**
```json
{
  "success": true,
  "data": {
    "id": "clyyyyyy",
    "name": "Q1 Outreach",
    "templateId": "clxxxxxx",
    "prospectIds": ["prospect-1", "prospect-2"],
    "status": "DRAFT",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**Validation errors `400`**
- `name` and `templateId` are required
- `prospectIds` must be an array of strings (optional, defaults to `[]`)

---

### List campaigns

```bash
curl http://localhost:3002/api/v1/campaigns
```

**Response `200`**
```json
{
  "success": true,
  "data": [{ "id": "clyyyyyy", "name": "Q1 Outreach", "status": "DRAFT", ... }]
}
```

---

### Get campaign

```bash
curl http://localhost:3002/api/v1/campaigns/clyyyyyy
```

Returns `404` if the campaign does not exist.

---

### Update campaign

```bash
curl -X PATCH http://localhost:3002/api/v1/campaigns/clyyyyyy \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Q1 Outreach — Revised",
    "prospectIds": ["prospect-1", "prospect-2", "prospect-3"]
  }'
```

At least one of `name`, `templateId`, or `prospectIds` must be provided. Status transitions happen through `/launch`, not PATCH.

---

### Launch campaign

Transitions the campaign `DRAFT → LAUNCHING`, calls Template Service via gRPC to render the template with the supplied variables, then transitions to `ACTIVE`.

```bash
curl -X POST http://localhost:3002/api/v1/campaigns/clyyyyyy/launch \
  -H 'Content-Type: application/json' \
  -d '{
    "variables": {
      "firstName": "Alice",
      "company": "Acme Corp",
      "email": "alice@acme.com"
    }
  }'
```

**Response `200` — success**
```json
{
  "success": true,
  "data": {
    "campaignId": "clyyyyyy",
    "status": "ACTIVE",
    "rendered": {
      "templateId": "clxxxxxx",
      "subject": "Welcome to Acme Corp, Alice!",
      "body": "Hi Alice, ..."
    },
    "circuitBreaker": { "state": "CLOSED", "fires": 1, "successes": 1, ... }
  }
}
```

**Response `503` — circuit breaker open**
```json
{
  "success": false,
  "error": "Template Service is unavailable. Circuit breaker is open.",
  "circuitBreaker": { "state": "OPEN", ... }
}
```

---

### Circuit breaker status

```bash
curl http://localhost:3002/api/v1/campaigns/circuit-breaker/status
```

```json
{
  "success": true,
  "data": {
    "state": "CLOSED",
    "fires": 5,
    "successes": 4,
    "failures": 1,
    "fallbacks": 0,
    "rejects": 0,
    "timeouts": 0
  }
}
```

## Running locally

```bash
# 1 — start the database
docker compose up campaign-db -d

# 2 — apply the schema
pnpm --filter @reachforge/campaign-service db:push

# 3 — start the service
pnpm --filter @reachforge/campaign-service dev
```

## Running tests

```bash
pnpm --filter @reachforge/campaign-service test
```

## Developer ownership

Developer 2
