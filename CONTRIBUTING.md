# Contributing to Croquis

Thanks for helping! This guide gets you from clone to pull request.

## Development setup

Requirements: Node 22+, pnpm 10+, Python 3 (for the demo site server). No Cloudflare account is needed.

```bash
pnpm install
cp .dev.vars.example .dev.vars                              # set AUTH_SECRET and ADMIN_TOKEN
pnpm build                                                 # tokens → shared → widget → dashboard → …
pnpm --filter @croquis/api migrate:local                   # local D1
pnpm dev:api                                               # http://localhost:8787 (API + dashboard + widget)
```

Open <http://localhost:8787>, create the owner with your `ADMIN_TOKEN`, create a project with **Widget visibility** set to *Always visible to every visitor* (the default only shows the widget to people who come through a review link; you can change it later in the project settings). Then try the widget on the demo site:

```bash
python3 -m http.server 4321 --directory examples/demo-site
# then open http://localhost:4321/#key=<ingest key>&api=http://localhost:8787
```

For dashboard work with hot reload, run `pnpm dev:dashboard` (Vite on :5173, proxying `/api` to :8787).

## Checks

| Command | What it checks |
|---|---|
| `pnpm lint` | Biome lint and formatting (`pnpm format` fixes) |
| `pnpm typecheck` | TypeScript in every package |
| `pnpm test` | Unit and integration tests (API tests run in workerd with real D1/R2) |
| `pnpm check:tokens` | No hardcoded design values in component CSS |
| `pnpm e2e` | Playwright end-to-end suite (run `pnpm build` first, and `pnpm exec playwright install chromium` once) |

CI runs all of them except `pnpm e2e` on every pull request, so run the end-to-end suite locally when you change a user flow.

## Ground rules

1. **Schemas first.** API shapes live in `@croquis/shared` (Zod). Change the schema, then the route, then the client and consumers. `PATCH` schemas never have defaults.
2. **Every route is authorised in one query.** Use `loadScoped` / `requireProject` with a permission from `security/permissions.ts`; add a test for cross-tenant access.
3. **Writes go through `UnitOfWork`.** Record an activity event for user-visible changes so webhooks and the activity log stay complete.
4. **D1 limits.** No N+1 queries (use joins, `json_each` for id lists, batches). Foreign keys are enforced: declare `ON DELETE` in migrations; delete R2 objects in code.
5. **Migrations are forward-only and data-preserving.** Add a new file, extend `test-node/migrations.test.ts`, and update `docs/data-model` in the same PR.
6. **No hardcoded design values.** Use `--cq-*` tokens; add a token if one is missing. Components follow ITCSS layers and BEM names ([ADR 0009](docs/adr/0009-design-tokens-and-css-architecture.md)).
7. **User-facing text is translated.** Add English and Japanese strings to the dashboard and widget dictionaries.
8. **Tests accompany behaviour.** New endpoint → test in `packages/api/test`; bug fix → regression test.
9. **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`), one topic per commit.

## Pull requests

- Keep them focused and explain the *why*. Screenshots for UI changes help.
- Breaking changes to the API, export format or MCP tools need a note in the pull request description.
- Architectural changes come with an [ADR](docs/adr).

## License

Contributions to `packages/api` and `packages/dashboard` are licensed under AGPL-3.0-or-later; contributions to `packages/widget`, `packages/mcp`, `packages/client`, `packages/shared` and `packages/tokens` under MIT ([ADR 0008](docs/adr/0008-license-split.md)).
