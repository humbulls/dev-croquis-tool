# Security

## Reporting a vulnerability

Please **do not** open a public issue. Report privately through [GitHub Security Advisories](https://github.com/humbulls/dev-croquis-tool/security/advisories/new) with reproduction steps and impact. We acknowledge within three working days, keep you informed, and credit you in the release notes unless you prefer otherwise.

Supported versions: the latest minor release. Security fixes are released as patch versions.

## Threat model

Croquis holds unreleased client work and accepts input from people outside the team. The table lists what we defend against and how.

| Asset / surface | Threat | Mitigation |
|---|---|---|
| Accounts | credential stuffing, weak passwords | Better Auth sessions (HttpOnly, SameSite=Lax), PBKDF2-SHA256 password hashes, minimum length 8, rate-limited sign-in / sign-up (Workers Rate Limiting) |
| First run | someone claiming a fresh deployment | `/setup` requires the operator's `ADMIN_TOKEN` and only works while no user exists |
| Sign-up | strangers joining an instance | invite-only by default (`SIGNUP_MODE=invite`); invitations are single-use, expire in 7 days and are bound to an email address |
| Tenancy | reading another workspace's data | every query is scoped through the resource's workspace in one statement with the caller's membership; invisible resources return 404 (no id probing); tests cover cross-tenant access |
| API keys | leaked or over-privileged keys | `crq_` keys stored as SHA-256, shown once, optional project limit and scopes, expiry, immediate revocation, `last_used_at` |
| Cookie sessions | CSRF | SameSite=Lax cookies plus an Origin check on every cookie-authenticated write; cross-origin callers must use API keys |
| Widget ingest key | spam, abuse, forged origins | the key is public but write-only; registered origins are enforced on the `Origin` header and the page URL; `activated` mode requires a share session; optional Cloudflare Turnstile check on the API for custom clients (the bundled widget does not send a token yet); per-IP rate limits; per-plan daily quotas on Croquis Cloud |
| Pins and threads on a client site | reading feedback with the public key | reading requires a share session token; internal notes, emails, assignees and environment details are never returned to guests |
| Share links | brute-forcing passwords, stale links | PBKDF2 passwords, rate-limited per link and IP; sessions are HMAC-signed and re-validated against the link on every request, so revocation and expiry take effect immediately |
| Screenshots and logs | public exposure, sensitive fields | stored in a private R2 bucket and served only through authorised routes; the widget blanks `input[type=password]` and `[data-croquis-mask]` elements in screenshots; captured network logs drop query strings and never include bodies |
| AI agents | prompt injection through feedback | comments record whether the author is verified; every agent-facing output fences comment bodies, suggested text and replies as untrusted data; author names, page URLs and element text are listed outside the fences ([ADR 0007](docs/adr/0007-untrusted-feedback-for-agents.md)); AI features use schema-validated structured output |
| Webhooks | forged deliveries, SSRF | Standard Webhooks HMAC signatures with per-endpoint secrets; HTTPS-only endpoints, redirects not followed, 10 s timeouts; Workers cannot reach private networks |
| Integration tokens | database leaks | GitHub / Linear tokens and Slack webhook URLs are encrypted with AES-256-GCM (`ENCRYPTION_KEY`, or a key derived from `AUTH_SECRET`) and never returned by the API |
| Supply chain | compromised dependencies | lockfile-pinned installs, Dependabot updates, minimal runtime dependencies in the embeddable packages |

## Operating a self-hosted instance

- Generate `AUTH_SECRET` with `openssl rand -hex 32` and keep `ADMIN_TOKEN` in Wrangler secrets. Rotating `AUTH_SECRET` signs everyone out and invalidates share sessions; without an `ENCRYPTION_KEY` it also makes stored integration credentials unreadable.
- Decide on `ENCRYPTION_KEY` before you connect the first integration. Stored credentials (GitHub, Linear, Slack) are not re-encrypted: setting `ENCRYPTION_KEY` later, changing it or removing it makes the existing ones undecryptable, and every integration has to be connected again.
- Set `PUBLIC_URL` to your instance's origin so links in emails, Slack and issues are correct.
- Register the origins of the sites you review; with none registered the widget accepts any origin.
- Keep `SIGNUP_MODE=invite` unless you run a public service.
- Comments store the full page URL, including the query string and fragment, so that reviewers can reopen the exact state they commented on. It is shown to workspace members and share-link guests and is passed on to exports, agents and GitHub / Linear issues. Don't collect feedback on URLs that carry tokens or personal data.
- Password-reset links carry a one-hour, single-use token in the URL. The bundled `wrangler.jsonc` therefore turns off per-request logs (`observability.logs.invocation_logs`). Keep that setting if you maintain your own config, and apply the same care to anything else that records request URLs, such as Logpush, `wrangler tail`, a proxy in front of the Worker, or the terminal output of `wrangler dev`.
- The widget sends element text and a trimmed `outerHTML` as context. `data-croquis-mask` only blanks a region in screenshots, and `data-croquis-ignore` only stops elements inside it from being selected; neither removes the region's text or HTML from the context of a comment on a surrounding element. Don't embed the widget on pages that render secrets into the DOM.

## Known limitations

- Remote MCP authenticates with API keys; OAuth for MCP clients is planned.
- Better Auth's cookie cache means a revoked session can remain valid for up to five minutes.
- Email is optional: without `RESEND_API_KEY` invitation links are copied by hand and the instance operator issues password-reset links (`POST /api/v1/admin/password-reset-links` with `ADMIN_TOKEN`).
