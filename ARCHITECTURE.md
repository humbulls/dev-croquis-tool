# Architecture

Croquis is a single Cloudflare Worker with one D1 database and one R2 bucket. This document is the map: what runs where, how a piece of feedback travels, and where to look in the code. Decisions and their trade-offs are recorded in [docs/adr](docs/adr).

## System context

```mermaid
flowchart LR
    team["Team<br/>(designers, developers, PMs)"]
    client["Client reviewer<br/>(no account)"]
    agent["AI coding agent<br/>(Claude Code, Cursor, …)"]
    site["Reviewed website<br/>(staging or production)"]
    subgraph cf["Cloudflare — one Worker"]
        croquis["Croquis"]
    end
    ext["GitHub · Linear · Slack<br/>webhook receivers"]
    ai["Workers AI · Anthropic · OpenAI"]

    team -- "dashboard (session)" --> croquis
    client -- "share link /s/…" --> croquis
    client -- "comments through the widget" --> site
    site -- "widget.js → public API (ingest key)" --> croquis
    agent -- "MCP (/mcp or npx @croquis/mcp) — API key" --> croquis
    croquis -- "issues, notifications, signed webhooks" --> ext
    croquis -- "structured generation" --> ai
```

## Containers

```mermaid
flowchart TB
    subgraph worker["Worker (packages/api)"]
        assets["Static assets<br/>dashboard SPA · share viewer · widget.js"]
        api["/api/v1 — Hono + OpenAPI<br/>REST, RFC 9457 errors, cursor pagination"]
        public["/api/v1/public — widget & share viewer<br/>ingest key · share session tokens"]
        auth["/api/auth — Better Auth<br/>sessions, email/password, GitHub/Google"]
        mcp["/mcp — remote MCP<br/>stateless Streamable HTTP"]
        cron["Cron trigger<br/>webhook retries · housekeeping"]
    end
    d1[("D1<br/>29 tables")]
    r2[("R2<br/>screenshots · logs")]

    api --> d1
    public --> d1
    public --> r2
    auth --> d1
    mcp -- "internal requests" --> api
    cron --> d1
```

| Path | Served by | Auth |
|---|---|---|
| `/`, `/projects/*`, `/s/*`, `/widget.js` | Workers Static Assets (SPA fallback) | — |
| `/api/auth/*` | Better Auth | cookie session |
| `/api/v1/*` | [`src/routes`](packages/api/src/routes) | session cookie, `crq_…` API key or `ADMIN_TOKEN` |
| `/api/v1/public/*` | [`src/routes/public.ts`](packages/api/src/routes/public.ts) | ingest key, share session token |
| `/mcp` | [`src/services/mcp-remote.ts`](packages/api/src/services/mcp-remote.ts) | API key |
| `/api/docs`, `/api/v1/openapi.json` | Scalar, generated from the route schemas | — |

## Packages

| Package | License | Role |
|---|---|---|
| [`shared`](packages/shared) | MIT | The contract: Zod schemas, constants, URL → page matching, the Markdown export. Everything else derives its types from here. |
| [`tokens`](packages/tokens) | MIT | Design tokens (W3C DTCG) and the generator that emits `--cq-*` custom properties, including the dark theme. |
| [`client`](packages/client) | MIT | Typed, dependency-free client for API v1. Used by the dashboard, the MCP server and your scripts. |
| [`widget`](packages/widget) | MIT | The embeddable script: shadow DOM UI, anchors, screenshots, diagnostics. ~16 kB gzip. |
| [`mcp`](packages/mcp) | MIT | MCP tools and prompts; runs over stdio (`npx @croquis/mcp`) and powers the remote `/mcp` endpoint. |
| [`dashboard`](packages/dashboard) | AGPL-3.0 | Preact app: inbox, board, sitemap, share, settings, and the client share viewer. |
| [`api`](packages/api) | AGPL-3.0 | The Worker: HTTP API, auth, migrations, outbox, integrations, AI. |

## Request pipeline

Every request to `/api/v1` passes the same middleware, in order ([`src/app.ts`](packages/api/src/app.ts)):

1. **Request id** — `cf-ray` or a UUID, echoed as `X-Request-Id` and in every problem document.
2. **CORS** — credentials only for trusted origins (`PUBLIC_URL`, `DASHBOARD_ORIGIN`); `/api/v1/public/*` is open without credentials.
3. **Principal** — a `crq_` API key (SHA-256 lookup), the `ADMIN_TOKEN`, or a Better Auth session; an invalid bearer token is rejected, never downgraded to cookies ([`security/principal.ts`](packages/api/src/security/principal.ts)).
4. **CSRF guard** — cookie-authenticated writes must come from our own origin.
5. **Route** — validated by its Zod schema (422 with field paths on failure), then authorised with one query that loads the resource *and* the caller's membership ([`security/access.ts`](packages/api/src/security/access.ts)) against the permission matrix ([`security/permissions.ts`](packages/api/src/security/permissions.ts)). Invisible resources are 404, insufficient role or scope is 403.
6. **Write** — a [`UnitOfWork`](packages/api/src/services/unit-of-work.ts) commits the change, its activity event and its webhook deliveries in one D1 batch, then delivers in `waitUntil`.

## Feedback lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant R as Reviewer (site + widget)
    participant W as Worker
    participant D as D1 / R2
    participant T as Team (dashboard)
    participant A as Agent (MCP)
    participant H as Webhooks / Slack

    R->>W: GET /public/widget/config (ingest key, origin check)
    R->>W: POST /public/share/{slug}/session (name, password)
    W-->>R: share session token
    R->>W: POST /public/ingest/comments (anchor, environment, suggestion, screenshot)
    W->>D: put screenshot → R2
    W->>D: batch: comment + attachments + activity_event + deliveries
    W-->>H: deliver comment.created (waitUntil; cron retries)
    T->>W: PATCH /comments/{id} (triage: priority, assignee, labels)
    A->>W: croquis_list_feedback → GET /projects/{id}/comments
    A->>A: find the element by selector / text, fix the code
    A->>W: croquis_report_fix → POST /comments/{id}/fix
    W->>D: status in_review + reply + comment.fixed
    R->>W: share viewer: confirm, approve the page
```

## Where to look

| Question | File |
|---|---|
| Which URL belongs to which page? | [`shared/src/url.ts`](packages/shared/src/url.ts) (`matchPage`), [`api/src/services/intake.ts`](packages/api/src/services/intake.ts) |
| How are pins re-found after a redeploy? | [`widget/src/anchor.ts`](packages/widget/src/anchor.ts) |
| How is the schema migrated? | [`api/migrations`](packages/api/migrations), [`api/test-node/migrations.test.ts`](packages/api/test-node/migrations.test.ts) |
| Webhook signing and retries | [`api/src/services/webhooks.ts`](packages/api/src/services/webhooks.ts) |
| AI providers and structured output | [`api/src/services/ai.ts`](packages/api/src/services/ai.ts), [`ai-tasks.ts`](packages/api/src/services/ai-tasks.ts) |
| Untrusted text in agent-facing output | [`shared/src/markdown.ts`](packages/shared/src/markdown.ts), [`mcp/src/format.ts`](packages/mcp/src/format.ts) |
| Design tokens and theming | [`tokens/src`](packages/tokens/src), [`dashboard/src/styles`](packages/dashboard/src/styles) |

## Quality gates

| Gate | Command |
|---|---|
| Types | `pnpm typecheck` (strict, `noUncheckedIndexedAccess`) |
| Unit and integration tests | `pnpm test` — API tests run inside workerd with real D1/R2 bindings |
| End-to-end | `pnpm e2e` — Playwright against `wrangler dev` and a demo client site |
| Lint and format | `pnpm lint` (Biome) |
| No hardcoded design values | `pnpm check:tokens` |
| Widget size budget | `pnpm --filter @croquis/widget build` fails above 20 kB gzip |
