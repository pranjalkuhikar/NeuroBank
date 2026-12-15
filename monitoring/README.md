# NeuroBank Monitoring Dashboard

A standalone local dashboard for service health and HTTP request activity. It runs separately from the banking frontend.

## Start

From the repository root:

```bash
npm run start:all
```

Open <http://localhost:5190>.

The dashboard is also available on its own:

```bash
npm --prefix monitoring start
```

## Run automated tests

From the repository root, run backend and frontend unit/integration tests:

```bash
npm test
```

Run the web browser smoke test separately:

```bash
npm --prefix client exec -- playwright install chromium
npm run test:e2e
```

The Testing Center can run the backend unit and HTTP integration suites. The root
commands also run web and mobile component tests.

## What it shows

- TCP reachability for the web client (5173), mobile app/Expo (8081), Auth (3001), Account (3003), Transition (3004), and Notification (3005). Checks try both IPv4 and IPv6 loopback.
- Live HTTP request start/completion events emitted by the four backend services.
- HTTP status codes, endpoint paths, request IDs, and request duration.
- A short in-memory event history (up to 300 events).

## Configuration

- Dashboard port: `MONITOR_PORT` (defaults to `5190`).
- Service middleware collector URL: `MONITOR_URL` (defaults to `http://localhost:5190`).

The dashboard binds to `127.0.0.1` and is intended for local development/demo use. Events are stored in memory and are cleared when the collector restarts. No banking credentials or request bodies are collected.

## Current scope

This first version records HTTP activity at each service boundary. A request ID is returned in the `x-request-id` response header. Full end-to-end tracing across internal HTTP calls and RabbitMQ consumers requires propagating that ID through those calls and emitting queue publish/consume events; that is a follow-up integration, not something this dashboard pretends to show yet.
