# Campaign Service

Owns campaign lifecycle management within ReachForge.

## Responsibility

The Campaign Service manages outreach campaigns: creation, scheduling, status transitions, and coordination with the Prospect and Template services. In Milestone 1 this service exposes health and readiness endpoints only.

## Port

`3002` (local), `campaign-service:3002` (Docker network)

## Environment variables

| Variable | Description |
|---|---|
| `CAMPAIGN_SERVICE_PORT` | Listening port (default 3002) |
| `CAMPAIGN_DATABASE_URL` | PostgreSQL connection string |
| `NODE_ENV` | `development` or `production` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, or `error` |

## Endpoints (Milestone 1)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/ready` | Readiness check including database ping |

## Planned endpoints (Milestone 2+)

- `POST /api/v1/campaigns` — create campaign
- `GET /api/v1/campaigns` — list campaigns
- `GET /api/v1/campaigns/:id` — get campaign
- `PATCH /api/v1/campaigns/:id/status` — transition campaign status

## Planned integrations

- Calls Prospect Service (REST) to validate prospects
- Calls Template Service (gRPC) to fetch templates
- Publishes events to RabbitMQ on campaign status changes

## Developer ownership

Developer 1
