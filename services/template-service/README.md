# Template Service

Owns email template management within ReachForge.  
Exposes a REST API for CRUD operations and a **gRPC server** that lets Campaign Service render templates synchronously.

## Ports

| Protocol | Port | Purpose |
|---|---|---|
| HTTP (REST) | `3003` | Template CRUD + health |
| gRPC | `50051` | `RenderTemplate` RPC |

Docker network names: `template-service:3003` / `template-service:50051`

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `TEMPLATE_SERVICE_PORT` | `3003` | HTTP listening port |
| `TEMPLATE_GRPC_PORT` | `50051` | gRPC listening port |
| `TEMPLATE_DATABASE_URL` | — | PostgreSQL connection string |
| `NODE_ENV` | `development` | Runtime environment |
| `LOG_LEVEL` | `info` | Log verbosity (`debug`/`info`/`warn`/`error`) |

## REST endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness check |
| `GET` | `/ready` | Readiness check (includes DB ping) |
| `POST` | `/api/v1/templates` | Create a template |
| `GET` | `/api/v1/templates` | List all templates |
| `GET` | `/api/v1/templates/:id` | Get one template |
| `PATCH` | `/api/v1/templates/:id` | Update a template |

### Create template — example

```bash
curl -X POST http://localhost:3003/api/v1/templates \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Welcome Email",
    "subject": "Welcome to {{company}}, {{firstName}}!",
    "body": "Hi {{firstName}},\n\nThank you for joining {{company}}.\nWe will reach out at {{email}} soon."
  }'
```

## gRPC contract

Proto file: [`contracts/proto/template/v1/template.proto`](../../../contracts/proto/template/v1/template.proto)

### `RenderTemplate` RPC

**Request**

| Field | Type | Description |
|---|---|---|
| `template_id` | `string` | UUID of the template to render |
| `variables` | `map<string, string>` | Variable name → value pairs |

Supported variables: `{{firstName}}`, `{{company}}`, `{{email}}`, or any custom `{{key}}` in the template body/subject.

**Response**

| Field | Type | Description |
|---|---|---|
| `template_id` | `string` | Echoes the requested template ID |
| `subject` | `string` | Rendered subject line |
| `body` | `string` | Rendered body |

**Error codes**

| gRPC status | Condition |
|---|---|
| `INVALID_ARGUMENT` | `template_id` missing or a required variable is absent |
| `NOT_FOUND` | No template with that ID exists |
| `INTERNAL` | Unexpected server error |

## Running locally

```bash
# 1 — start the database
docker compose up template-db -d

# 2 — apply the schema
pnpm --filter @reachforge/template-service db:push

# 3 — start the service (HTTP :3003 + gRPC :50051)
pnpm --filter @reachforge/template-service dev
```

## Testing the gRPC server

The test client creates a template via REST then calls `RenderTemplate` over gRPC:

```bash
# from the repo root
pnpm --filter @reachforge/template-service grpc:test

# or supply an existing template ID
TEMPLATE_ID=<cuid> pnpm --filter @reachforge/template-service grpc:test
```

Expected output:

```
Creating a test template via REST…
Template created: clxxxxxx

Calling RenderTemplate on localhost:50051…

✓ RenderTemplate succeeded
  templateId: clxxxxxx
  subject   : Welcome to Acme Corp, Alice!
  body      :
    Hi Alice,
    
    Thank you for joining Acme Corp.
    We will reach out at alice@acme.com soon.
```

You can also use any gRPC client (e.g. [grpcurl](https://github.com/fullstorydev/grpcurl)):

```bash
grpcurl -plaintext \
  -proto contracts/proto/template/v1/template.proto \
  -d '{"template_id":"<id>","variables":{"firstName":"Alice","company":"Acme","email":"alice@acme.com"}}' \
  localhost:50051 \
  template.v1.TemplateService/RenderTemplate
```

## Developer ownership

Developer 3
