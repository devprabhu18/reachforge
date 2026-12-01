# Outreach Service

Owns outreach activity execution and delivery tracking within ReachForge.

## Responsibility

The Outreach Service handles the actual sending of outreach emails (via Mailpit locally) and records delivery results. It consumes events from RabbitMQ when campaigns trigger outreach and publishes delivery result events back. In Milestone 1 this service exposes health and readiness endpoints only.

## Port

`3004` (local), `outreach-service:3004` (Docker network)

## Environment variables

| Variable | Description |
|---|---|
| `OUTREACH_SERVICE_PORT` | Listening port (default 3004) |
| `OUTREACH_DATABASE_URL` | PostgreSQL connection string |
| `NODE_ENV` | `development` or `production` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, or `error` |

## Endpoints (Milestone 1)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/ready` | Readiness check including database ping |

## Planned endpoints (Milestone 2+)

- `GET /api/v1/outreach` — list outreach activity
- `GET /api/v1/outreach/:id` — get outreach record

## Planned integrations

- Consumes `campaign.outreach_requested` events from RabbitMQ
- Sends emails via Mailpit SMTP (local development)
- Publishes `outreach.delivered` and `outreach.failed` events to RabbitMQ

## Developer ownership

Developer 3
