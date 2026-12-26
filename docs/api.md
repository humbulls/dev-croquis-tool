# API

Everything the dashboard does is available through the REST API at `/api/v1`.

- **Reference:** `/api/docs` on your instance (interactive), `/api/v1/openapi.json` (OpenAPI 3.1).
- **Client:** `@croquis/client` (TypeScript, zero dependencies).

## Authentication

| Method | Use |
|---|---|
| `Authorization: Bearer crq_…` | API keys for scripts, CI and agents. Created per workspace, optionally limited to one project and to scopes (`projects:read`, `pages:write`, `comments:write`, `ai:run`, `webhooks:write`, … — `:write` implies `:read`, `*` is everything). |
| Session cookie | The dashboard (same origin). Cross-origin cookie writes are rejected; use a key. |
| `Authorization: Bearer <ADMIN_TOKEN>` | Instance operator: every workspace. For automation of the instance itself. |

Public endpoints for the widget and share viewer live under `/api/v1/public` and use the project ingest key or a share session token.

## Conventions

**Errors** are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem details. Switch on `code`:

```json
{
  "type": "urn:croquis:error:validation_failed",
  "title": "Validation failed",
  "status": 422,
  "code": "validation_failed",
  "errors": [{ "path": "anchor.rel_x", "message": "Too big: expected number to be <=1" }],
  "request_id": "8c1f…"
}
```

Resources you cannot see return `404` (so ids cannot be probed); `403` means you can see it but your role or key scope does not allow the action.

**Lists** return `{ "data": [...], "next_cursor": "…" | null }`; pass `?cursor=` for the next page and `?limit=` (max 200).

**Partial updates** (`PATCH`) change only the fields you send.

**IDs** are UUIDs; timestamps are epoch milliseconds.

## Examples

```bash
BASE=https://croquis.example.com/api/v1
KEY="Authorization: Bearer $CROQUIS_API_KEY"

# Open, high-priority comments on a project
curl -s -H "$KEY" "$BASE/projects/$PROJECT/comments?status=open&priority=high,urgent"

# Assign and prioritise
curl -s -X PATCH -H "$KEY" -H 'Content-Type: application/json' \
  -d '{"priority":"high","assignee_user_id":"…"}' "$BASE/comments/$COMMENT"

# Report a fix from CI
curl -s -X POST -H "$KEY" -H 'Content-Type: application/json' \
  -d "{\"commit_sha\":\"$GITHUB_SHA\",\"deploy_url\":\"$PREVIEW_URL\"}" "$BASE/comments/$COMMENT/fix"

# The whole project as Markdown for an LLM
curl -s -H "$KEY" "$BASE/projects/$PROJECT/export?format=markdown"
```

```ts
import { CroquisClient, CroquisApiError } from '@croquis/client';

const croquis = new CroquisClient({ baseUrl: 'https://croquis.example.com', apiKey: process.env.CROQUIS_API_KEY });

for await (const comment of croquis.paginate((cursor) => croquis.comments.list(projectId, { cursor, status: ['open'] }))) {
  console.log(`#${comment.number} ${comment.page_path}: ${comment.body}`);
}

try {
  await croquis.comments.fix(commentId, { commit_sha: 'a1b2c3d', note: 'Enlarged the CTA' });
} catch (error) {
  if (error instanceof CroquisApiError && error.code === 'comment_not_found') { /* … */ }
}
```

## Webhooks

Add endpoints in **Project settings → Webhooks** (HTTPS only). Events:

`project.created`, `project.updated`, `page.created`, `page.updated`, `page.deleted`, `page.approved`, `page.changes_requested`, `comment.created`, `comment.updated`, `comment.status_changed`, `comment.assigned`, `comment.fixed`, `comment.deleted`, `reply.created`, `review_round.opened`, `review_round.closed`.

Payload:

```json
{
  "id": "7c7d…",
  "type": "comment.created",
  "timestamp": "2026-09-25T12:00:00.000Z",
  "project_id": "…",
  "actor": { "type": "guest", "id": "…", "name": "Aiko Tanaka" },
  "data": { "kind": "bug", "body": "…", "page_url": "…", "page_path": "/pricing" }
}
```

`body` is cut at 500 characters. `comment.created` has no `number`, because the number is assigned while the comment is saved; later comment events (`comment.status_changed`, `comment.assigned`, …) include `data.number`.

Deliveries follow [Standard Webhooks](https://www.standardwebhooks.com): verify the `webhook-signature` header (HMAC-SHA256 of `${webhook-id}.${webhook-timestamp}.${body}` with the base64 part of your `whsec_` secret) using any Standard Webhooks library, and de-duplicate by `webhook-id`. Failed deliveries are retried after 1 min, 5 min, 30 min, 2 h, 5 h, 10 h and 10 h; `410 Gone` disables the endpoint.

```ts
import { Webhook } from 'standardwebhooks';

const event = new Webhook(process.env.CROQUIS_WEBHOOK_SECRET!).verify(rawBody, headers);
```

## Rate limits

Public endpoints (widget, share links, sign-in) are rate limited per client IP. Authenticated endpoints are bounded by Cloudflare's platform limits. `429` responses include `Retry-After` (`X-Retry-After` when Better Auth's own limiter on `/api/auth` answers).
