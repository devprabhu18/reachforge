# Prospect Service

Manages B2B prospects (companies and contacts) for the ReachForge platform.

## Responsibility

Owns all prospect data: companies, individual contacts, tags, and import history.
No other service may access this service's database directly.

## Endpoints (Milestone 1)

| Method | Path      | Description              |
|--------|-----------|--------------------------|
| GET    | /health   | Liveness check           |
| GET    | /ready    | Readiness (includes DB)  |

## Local Development

```bash
cp ../../.env.example ../../.env
pnpm install
pnpm dev
```

Service runs on port **3001** by default.

## Environment Variables

| Variable                 | Description              |
|--------------------------|--------------------------|
| PROSPECT_SERVICE_PORT    | HTTP port (default 3001) |
| PROSPECT_DATABASE_URL    | PostgreSQL connection URL |
| NODE_ENV                 | development / production |
| LOG_LEVEL                | debug / info / warn / error |
