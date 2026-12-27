# 0008 — AGPL server, MIT embeddable packages

**Status:** Accepted · 2026-09

## Context
We want contributions to the hosted product to flow back, but the pieces that customers embed in their own code — the widget on their site, the MCP server in their agent setup, the client in their scripts — must be usable without license concerns.

## Decision
- `packages/api` and `packages/dashboard` (the server) are **AGPL-3.0-or-later**. Running a modified version as a network service requires offering its source.
- `packages/widget`, `packages/mcp`, `packages/client`, `packages/shared` and `packages/tokens` are **MIT**. Each has its own `LICENSE` file and `license` field.
- A hosted Croquis Cloud runs the same code.

## Consequences
- Agencies can embed the widget in client sites and ship MCP configs without copyleft obligations.
- Forks that offer Croquis as a service must publish their changes.
