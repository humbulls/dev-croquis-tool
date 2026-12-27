# 0003 — API conventions: OpenAPI from Zod, RFC 9457, cursor pagination

**Status:** Accepted · 2026-09

## Context
The API is used by the dashboard, the widget, MCP agents and customers' scripts. Agents in particular need precise, machine-readable contracts and errors they can act on.

## Decision
- Schemas live once, in `@croquis/shared` (Zod). Routes are declared with `@hono/zod-openapi`, which validates input and generates an OpenAPI 3.1 document served at `/api/v1/openapi.json` (reference UI at `/api/docs`).
- Errors are RFC 9457 problem details with a stable `code` (`comment_not_found`, `validation_failed` with field paths, `quota_exceeded`…) and the request id.
- Lists return `{ data, next_cursor }` with opaque keyset cursors — stable under inserts and O(limit) at any depth.
- `PATCH` bodies are explicit schemas without defaults, so partial updates never reset fields.
- Resources are shallowly nested: collections under their parent (`/projects/{id}/comments`), items at the top (`/comments/{id}`).

## Consequences
- The typed client and MCP tools are thin; breaking a schema breaks the build of every consumer.
- Every endpoint documents its failure modes; clients switch on `code`, not on English text.
