# Template Service

Owns email template management within ReachForge.

## Responsibility

The Template Service manages reusable email templates: creation, versioning, variable substitution placeholders, and rendering. In Milestone 1 this service exposes health and readiness endpoints only.

## Port

`3003` (local), `template-service:3003` (Docker network)

## Environment variables

| Variable | Description |
|---|---|
| `TEMPLATE_SERVICE_PORT` | Listening port (default 3003) |
| `TEMPLATE_DATABASE_URL` | PostgreSQL connection string |
| `NODE_ENV` | `development` or `production` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, or `error` |

## Endpoints (Milestone 1)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/ready` | Readiness check including database ping |

## Planned endpoints (Milestone 2+)

- `POST /api/v1/templates` — create template
- `GET /api/v1/templates` — list templates
- `GET /api/v1/templates/:id` — get template
- `POST /api/v1/templates/:id/render` — render template with variables

## Planned integrations

- Exposes a gRPC endpoint consumed by the Campaign Service for template retrieval

## Developer ownership

Developer 3
