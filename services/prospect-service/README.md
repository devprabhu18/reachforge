# Prospect Service

Manages B2B prospects (companies and contacts) for the ReachForge platform.

## Responsibility

Owns all prospect data. No other service may access this service's database directly.
The Campaign Service queries individual prospects via REST (`GET /api/v1/prospects/:id`) to validate them before launching a campaign.

## Endpoints

| Method  | Path                     | Description              |
|---------|--------------------------|--------------------------|
| GET     | /health                  | Liveness check           |
| GET     | /ready                   | Readiness (includes DB)  |
| POST    | /api/v1/prospects        | Create a prospect        |
| GET     | /api/v1/prospects        | List all prospects       |
| GET     | /api/v1/prospects/:id    | Get a prospect by ID     |
| PATCH   | /api/v1/prospects/:id    | Update a prospect        |

## Prospect fields

| Field       | Type            | Required | Notes                                      |
|-------------|-----------------|----------|--------------------------------------------|
| id          | string (cuid)   | auto     | Generated on creation                      |
| email       | string          | yes      | Must be valid format; unique               |
| firstName   | string          | yes      |                                            |
| lastName    | string          | yes      |                                            |
| company     | string          | no       | Defaults to empty string                   |
| phone       | string          | no       | Optional phone number                      |
| source      | string          | no       | Lead source (e.g. `web`, `referral`)       |
| status      | ProspectStatus  | no       | Defaults to `NEW`                          |
| createdAt   | datetime        | auto     |                                            |
| updatedAt   | datetime        | auto     |                                            |

**ProspectStatus values:** `NEW` · `CONTACTED` · `QUALIFIED` · `UNQUALIFIED` · `CONVERTED`

## API examples

### Create a prospect

```bash
curl -X POST http://localhost:3001/api/v1/prospects \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@acme.com",
    "firstName": "Alice",
    "lastName": "Smith",
    "company": "Acme Corp",
    "phone": "+1-555-0100",
    "source": "web",
    "status": "NEW"
  }'
```

**201 Created**
```json
{
  "success": true,
  "data": {
    "id": "clxyz123",
    "email": "alice@acme.com",
    "firstName": "Alice",
    "lastName": "Smith",
    "company": "Acme Corp",
    "phone": "+1-555-0100",
    "source": "web",
    "status": "NEW",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**400 Bad Request** — missing required field or invalid email/status
**409 Conflict** — email already exists

---

### List prospects

```bash
curl http://localhost:3001/api/v1/prospects
```

**200 OK**
```json
{
  "success": true,
  "data": [ /* array of Prospect objects, ordered by createdAt desc */ ]
}
```

---

### Get a prospect by ID

```bash
curl http://localhost:3001/api/v1/prospects/clxyz123
```

**200 OK** — returns the Prospect object  
**404 Not Found** — no prospect with that ID

---

### Update a prospect

```bash
curl -X PATCH http://localhost:3001/api/v1/prospects/clxyz123 \
  -H "Content-Type: application/json" \
  -d '{ "status": "CONTACTED", "phone": "+1-555-9999" }'
```

**200 OK** — returns the updated Prospect object  
**400 Bad Request** — empty body, invalid email format, or invalid status value  
**404 Not Found** — no prospect with that ID  
**409 Conflict** — email already in use by another prospect

---

## Validation rules

- `email`, `firstName`, `lastName` are required on creation.
- `email` must match a valid email format (`user@domain.tld`).
- `status` must be one of: `NEW`, `CONTACTED`, `QUALIFIED`, `UNQUALIFIED`, `CONVERTED`.
- Supplying a duplicate `email` returns `409 Conflict`.
- PATCH requires at least one field; an empty body returns `400`.

## Local development

```bash
# From the monorepo root
cp .env.example .env
pnpm install

# Start infrastructure (DB, RabbitMQ, etc.)
pnpm dev:infra

# Push schema & generate Prisma client
cd services/prospect-service
pnpm db:push       # creates/migrates the table
pnpm db:generate   # regenerates the TypeScript client

# Run service in watch mode
pnpm dev
```

## Running tests

```bash
cd services/prospect-service
pnpm test
```

Tests use Vitest + Supertest with a mocked Prisma client — no database connection required.

## Environment variables

| Variable                  | Default                                            | Description              |
|---------------------------|----------------------------------------------------|--------------------------|
| `PROSPECT_SERVICE_PORT`   | `3001`                                             | HTTP port                |
| `PROSPECT_DATABASE_URL`   | `postgresql://prospect_user:prospect_pass@localhost:5432/prospect_db` | PostgreSQL URL |
| `NODE_ENV`                | `development`                                      | Runtime environment      |
| `LOG_LEVEL`               | `info`                                             | `debug`/`info`/`warn`/`error` |
