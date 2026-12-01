# Mailpit

Local SMTP trap and web interface.

No real email is delivered. Mailpit captures all SMTP messages sent by the
Outreach Service and makes them inspectable via the web UI.

## Ports

| Port | Protocol | Description |
|------|----------|-------------|
| 1025 | SMTP     | Accept outbound email from services |
| 8025 | HTTP     | Web UI — browse captured messages |

## Access

Web UI: http://localhost:8025

## Configuration

Mailpit requires no additional configuration for Milestone 1.
Data is stored in a named Docker volume (`mailpit-data`).
