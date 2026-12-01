# Outreach Service

Owns outreach activity execution and delivery tracking within ReachForge.

## Responsibility

The Outreach Service handles the actual sending of outreach emails (via Mailpit locally) and records delivery results. It consumes `outreach.requested` events from RabbitMQ, persists records in `outreach_db`, and publishes `outreach.sent` / `outreach.failed` events back. This service does not access any other service's database.

## Port

`3004` (local), `outreach-service:3004` (Docker network)

## Endpoints

| Method | Path                   | Description                                      |
|--------|------------------------|--------------------------------------------------|
| GET    | `/health`              | Liveness check                                   |
| GET    | `/ready`               | Readiness check including database ping          |
| GET    | `/api/v1/outreach`     | List outreach records (supports filtering)       |
| GET    | `/api/v1/outreach/:id` | Get a single outreach record by ID               |

## Outreach fields

| Field         | Type            | Notes                                              |
|---------------|-----------------|----------------------------------------------------|
| id            | string (cuid)   | Generated on creation                              |
| eventId       | string          | Unique; used for idempotency                       |
| correlationId | string          | Ties the record back to the originating campaign   |
| campaignId    | string          | ID of the campaign that triggered this outreach    |
| prospectId    | string          | ID of the target prospect                          |
| recipient     | string          | Email address the outreach was sent to             |
| subject       | string          | Email subject line                                 |
| body          | string          | HTML email body                                    |
| status        | OutreachStatus  | Current processing state                           |
| errorCode     | string?         | Set on failure                                     |
| retryable     | boolean?        | Set on failure                                     |
| processedAt   | datetime?       | When the email was sent or failed                  |
| createdAt     | datetime        | Auto-generated                                     |
| updatedAt     | datetime        | Auto-updated                                       |

**OutreachStatus values:** `PENDING` · `PROCESSING` · `SENT` · `FAILED`

## API examples

### List outreach records

```bash
# All records
curl http://localhost:3004/api/v1/outreach

# Filter by campaign
curl "http://localhost:3004/api/v1/outreach?campaignId=<id>"

# Filter by status
curl "http://localhost:3004/api/v1/outreach?status=FAILED"

# Combined filter
curl "http://localhost:3004/api/v1/outreach?campaignId=<id>&status=SENT"
```

**200 OK**
```json
{
  "success": true,
  "data": [
    {
      "id": "clxyz123",
      "eventId": "evt-abc",
      "campaignId": "camp-1",
      "prospectId": "pros-1",
      "recipient": "alice@acme.com",
      "subject": "Hello Alice",
      "status": "SENT",
      "processedAt": "2026-01-01T12:00:00.000Z",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T12:00:00.000Z"
    }
  ]
}
```

**400 Bad Request** — invalid `status` query parameter value

---

### Get outreach by ID

```bash
curl http://localhost:3004/api/v1/outreach/clxyz123
```

**200 OK** — returns the full Outreach record  
**404 Not Found** — no record with that ID

## Running tests

```bash
cd services/outreach-service
pnpm test
```

Tests use Vitest + Supertest with a mocked Prisma client — no database connection required.

## Local development

```bash
# From the monorepo root
cp .env.example .env
pnpm install

# Start infrastructure
pnpm dev:infra

# Push schema & generate Prisma client
cd services/outreach-service
pnpm db:push
pnpm db:generate

# Run service in watch mode
pnpm dev
```

## Environment variables

| Variable                   | Default                                                                 | Description              |
|----------------------------|-------------------------------------------------------------------------|--------------------------|
| `OUTREACH_SERVICE_PORT`    | `3004`                                                                  | HTTP port                |
| `OUTREACH_DATABASE_URL`    | `postgresql://outreach_user:outreach_pass@localhost:5435/outreach_db`   | PostgreSQL URL           |
| `NODE_ENV`                 | `development`                                                           | Runtime environment      |
| `LOG_LEVEL`                | `info`                                                                  | `debug`/`info`/`warn`/`error` |
| `RABBITMQ_URL`             | `amqp://reachforge:reachforge_pass@localhost:5672/reachforge`           | RabbitMQ connection      |
| `MAILPIT_SMTP_HOST`        | `localhost`                                                             | SMTP host                |
| `MAILPIT_SMTP_PORT`        | `1025`                                                                  | SMTP port                |
| `SMTP_FROM`                | `outreach@reachforge.local`                                             | Sender address           |
