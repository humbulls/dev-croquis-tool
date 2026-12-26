# Self-hosting

Croquis runs as one Cloudflare Worker with a D1 database and an R2 bucket. The Workers free plan covers a typical agency; the paid plan raises CPU and request limits.

## Option A — Deploy to Cloudflare button

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/humbulls/dev-croquis-tool)

The button forks the repository into your GitHub account, provisions D1 and R2, sets up Workers Builds (every push to `main` redeploys) and prompts for:

| Secret | Value |
|---|---|
| `AUTH_SECRET` | 32+ random bytes — `openssl rand -hex 32`. Signs sessions and review-link tokens. |
| `ADMIN_TOKEN` | A long random password you keep. You enter it once at `/setup`, and it authorises operator actions. |

The build runs `pnpm build`; the deploy step applies D1 migrations and deploys the Worker (`pnpm run deploy`). Open the Worker URL and create the owner account.

## Option B — Wrangler CLI

```bash
git clone https://github.com/humbulls/dev-croquis-tool && cd dev-croquis-tool
pnpm install && pnpm build

npx wrangler login
npx wrangler d1 create croquis           # copy the database_id into wrangler.jsonc
npx wrangler r2 bucket create croquis-attachments
npx wrangler secret put AUTH_SECRET      # openssl rand -hex 32
npx wrangler secret put ADMIN_TOKEN

pnpm run deploy                          # applies migrations, then deploys
```

Keep your real `database_id` out of your fork's history by copying `wrangler.jsonc` to `wrangler.prod.jsonc` (git-ignored) and passing it to both steps (`pnpm run deploy -c …` would only reach the second one):

```bash
npx wrangler d1 migrations apply DB -c wrangler.prod.jsonc --remote
npx wrangler deploy -c wrangler.prod.jsonc
```

## Configuration

Variables go in `wrangler.jsonc` → `vars`; secrets via `wrangler secret put`.

| Name | Type | Default | Purpose |
|---|---|---|---|
| `AUTH_SECRET` | secret | — (required) | Signs sessions and share tokens; derives the integration encryption key if `ENCRYPTION_KEY` is unset |
| `ADMIN_TOKEN` | secret | — | Required for `/setup`; operator bearer token (all workspaces) |
| `PUBLIC_URL` | var | request origin | Canonical URL used in emails, Slack messages and issues. When unset, emails use the origin of the request, and Slack messages and issues have no link back to Croquis |
| `SIGNUP_MODE` | var | `invite` | `invite` or `open` |
| `DASHBOARD_ORIGIN` | var | — | Extra origins allowed to call the API with cookies (comma-separated) |
| `ENCRYPTION_KEY` | secret | derived | Base64 32-byte key for integration secrets. Set it before connecting integrations; setting or changing it later means connecting them again |
| `AI_PROVIDER` | var | auto | `workers-ai`, `anthropic`, `openai` or `none` |
| `AI_MODEL` | var | provider default | e.g. `claude-sonnet-5`, `gpt-5-mini`, `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | secret | — | Use a hosted model instead of Workers AI |
| `RESEND_API_KEY`, `EMAIL_FROM` | secret / var | — | Send invitations and password resets by email |
| `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET` | secret | — | Social sign-in (callback: `<PUBLIC_URL>/api/auth/callback/<provider>`) |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | var / secret | — | Require a Turnstile token for anonymous feedback. The bundled widget does not send one yet, so enabling this rejects its anonymous comments (403); use it only with a custom client |
| `EDITION` | var | `self-hosted` | `cloud` enables per-plan quotas |

Bindings in `wrangler.jsonc`: `DB` (D1), `BUCKET` (R2), `ASSETS` (dashboard build), `AI` (Workers AI), `PUBLIC_RATE_LIMITER` (rate limiting) and a cron trigger for webhook retries and cleanup.

## Custom domain

Add a custom domain to the Worker in the Cloudflare dashboard, then set `PUBLIC_URL` to it. Update any widget snippets that point at the `workers.dev` URL.

## Upgrading

Pull the new version (or sync your fork) and deploy again — `pnpm run deploy` applies pending migrations first. Migrations are forward-only and preserve data; v0 installs are upgraded in place (projects move into a default workspace that `/setup` claims, project tokens keep working as API keys).

Coming from v0, carry your existing resources over to the new root `wrangler.jsonc` before deploying: your `database_id`, and the R2 `bucket_name` you already use. The v0 guide created `croquis-screenshots`, while the new default is `croquis-attachments`; with the wrong bucket, existing screenshots are not found.

v1 also needs `AUTH_SECRET`, which v0 did not have, and a fresh build of the dashboard and widget. Secrets belong to a Worker name: the v0 Worker was called `croquis-api` and the new default is `croquis`, so set `ADMIN_TOKEN` again unless you keep the old `name` in `wrangler.jsonc`.

```bash
pnpm install && pnpm build
npx wrangler secret put AUTH_SECRET      # openssl rand -hex 32
npx wrangler secret put ADMIN_TOKEN      # only if the Worker name changed
pnpm run deploy
```

If your settings live in `wrangler.prod.jsonc`, replace `pnpm run deploy` with the two commands from Option B, and add `-c wrangler.prod.jsonc` to the `secret` commands above and the `d1` commands under Backups.

Then replace the embed on every reviewed site. The v0 script (`croquis-widget.js`, hosted separately) posts to `/ingest/comments`, which v1 no longer has, so its comments are lost until you switch to the script the Worker serves. Existing ingest keys stay valid, and migrated projects keep the widget visible to every visitor:

```html
<script src="https://<your Worker>/widget.js" data-croquis-key="ing_…" defer></script>
```

The Worker now serves the dashboard too, so a separately hosted v0 dashboard can be retired.

Read the release notes before upgrading across a major version.

## Backups

D1 keeps point-in-time recovery (Time Travel) for 7 days on the Workers free plan and 30 days on the paid plan:

```bash
npx wrangler d1 time-travel info croquis
npx wrangler d1 time-travel restore croquis --timestamp=<unix seconds>
```

For offline copies, `npx wrangler d1 export croquis --remote --output backup.sql`. Screenshots in R2 can be copied with any S3-compatible tool.

## Operations

- **Password resets without email:** `curl -X POST https://croquis.example.com/api/v1/admin/password-reset-links -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"email":"someone@example.com"}'` returns a one-hour link.
- **Logs:** Workers observability is enabled; every error response carries a `request_id`, and unexpected errors (500) are logged with it. Per-request logs are off because password-reset links carry their token in the URL — keep `observability` as it is in `wrangler.jsonc` if you use your own config. If the mail provider is down or rejects the API key, every reset request gets the same error (`503 email_unavailable`). If it refuses a single email, or the reset token cannot be stored, only the log says so (`password reset email could not be delivered`, `password reset request failed`), because telling the person asking would reveal that the account exists.
- **Webhook retries** run every five minutes; dead deliveries can be retried from project settings.
