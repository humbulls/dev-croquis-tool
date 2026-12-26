# 0001 — One Cloudflare Worker with D1, R2 and static assets

**Status:** Accepted · 2026-09

## Context
Review tools are usually a SaaS or a multi-service deployment (app server, database, object storage, queue, CDN). Agencies and in-house teams want to self-host feedback that contains client work, but will not operate a stack for it. v0 shipped as a Worker plus a separate Pages dashboard, which meant two deployments, CORS between them and two URLs to configure.

## Decision
Ship one Worker that serves the API (`/api/*`), the remote MCP endpoint (`/mcp`) and the dashboard, share viewer and widget as Workers Static Assets (`run_worker_first` for the dynamic paths, SPA fallback for the rest). State lives in one D1 database and one R2 bucket. Webhook retries and housekeeping run on a cron trigger instead of a queue.

## Consequences
- A "Deploy to Cloudflare" button provisions everything; the free plan is enough for most teams.
- The dashboard and API share an origin: cookies are first-party, no CORS for the app itself.
- D1's limits shape the code: batches instead of interactive transactions, a fixed number of queries per request (no N+1), 100 bound parameters per statement (ids travel as one JSON parameter to `json_each`).
- Workers AI is remote-only, so local development uses a `local` wrangler environment without it.
