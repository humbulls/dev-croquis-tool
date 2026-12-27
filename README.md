<div align="center">

# Croquis

**Plan the sitemap, draft the content and collect feedback on the live site — then let your AI agent fix it.**

Open-source website review for agencies and product teams. Self-hosted on Cloudflare in one click.

[![CI](https://github.com/humbulls/dev-croquis-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/humbulls/dev-croquis-tool/actions/workflows/ci.yml)
[![License: AGPL-3.0 / MIT](https://img.shields.io/badge/license-AGPL--3.0%20%2F%20MIT-blue)](#license)
[![OpenAPI 3.1](https://img.shields.io/badge/API-OpenAPI%203.1-6a5adf)](docs/api.md)
[![MCP](https://img.shields.io/badge/MCP-25%20tools-6a5adf)](docs/mcp.md)

[**Deploy**](#deploy-in-one-click) · [Docs](#documentation) · [日本語](README.ja.md)

![Croquis inbox: pinned feedback with screenshot, text suggestion and environment](docs/images/v1/inbox.png)

</div>

## Why Croquis

Website feedback usually lives in three places: a spreadsheet for the sitemap, a doc for the copy and a screenshot tool for review. Croquis puts all three on the same **page** — so "what is still open on `/pricing`?" has one answer — and closes the loop with the people and agents who fix things.

- **Feedback where it happens.** Reviewers click any element on your staging or live site. Croquis records a pin that survives redeploys (selector, XPath *and* text), a screenshot with the element outlined, viewport, browser, console errors and failed requests — and an optional *"change this text to…"* suggestion.
- **Clients don't need accounts.** Send a review link. They browse the sitemap and drafted copy, comment, and approve pages — with a password and expiry if you want.
- **A real inbox.** Priorities, assignees, labels, statuses from *open* to *in review*, a kanban board, search by `#number`, and comments that match no page yet wait in their own queue until you create it.
- **Built for AI agents.** A Model Context Protocol server gives Claude Code, Cursor and friends 25 tools to read feedback with full context, fix the code and report the commit or preview back. Reviewer text is always handed over as untrusted data.
- **AI where it saves time.** Draft a sitemap from a brief, draft page copy, summarise open feedback, de-duplicate and title comments, and proofread Japanese and English copy for typos and inconsistent wording (表記ゆれ).
- **Yours to run.** One Cloudflare Worker, one D1 database, one R2 bucket — the free plan is enough for most teams. AGPL server, MIT widget and SDKs.

## Tour

| | |
|---|---|
| ![Widget on a client site: comment on an element with a text suggestion](docs/images/v1/widget-composer.png) | ![Pins on the live page](docs/images/v1/widget-pins.png) |
| **The widget** — click, describe, suggest new text, attach a screenshot. | **Pins** stay attached to their element as the site changes. |
| ![Kanban board](docs/images/v1/board.png) | ![Sitemap with content and approvals](docs/images/v1/sitemap.png) |
| **Board** — drag feedback through your workflow. | **Sitemap** — pages, drafted content blocks and client approvals. |
| ![Client share viewer](docs/images/v1/share-viewer.png) | ![Dark mode in Japanese](docs/images/v1/inbox-dark-ja.png) |
| **Share viewer** — clients review copy, comment and approve. | **Dark mode and Japanese** throughout. |

## How it works

```mermaid
flowchart LR
    R["Reviewer on your site<br/>(widget)"] -- "pins, screenshots,<br/>text suggestions" --> C
    L["Client<br/>(review link)"] -- "comments, approvals" --> C
    subgraph C["Croquis — one Cloudflare Worker"]
        direction TB
        P["Sitemap · content · inbox · board"]
    end
    T["Your team<br/>(dashboard)"] <--> C
    A["AI agent<br/>(MCP)"] -- "read feedback · report fixes" --> C
    C -- "issues · messages · signed webhooks" --> X["GitHub · Linear · Slack"]
```

## Deploy in one click

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/humbulls/dev-croquis-tool)

1. The button copies the repository to your GitHub account, provisions the D1 database and R2 bucket, and asks for two secrets: `AUTH_SECRET` (`openssl rand -hex 32`) and `ADMIN_TOKEN` (your operator password).
2. Open the deployed URL, enter the `ADMIN_TOKEN` and create the owner account.
3. Create a project, paste the widget snippet into your site, and share a review link.

Prefer the CLI? Follow [self-hosting](docs/self-hosting.md): create the D1 database, the R2 bucket and the two secrets, then run `pnpm run deploy`.

## Add the widget to a site

```html
<script src="https://croquis.example.com/widget.js" data-croquis-key="ing_…" defer></script>
```

By default the widget only appears for reviewers who open your site through a site link from **Share & review → More → Copy site link** (`?croquis=…`), so visitors never see it. Switch a project to *always* for open beta feedback. Details: [widget guide](docs/widget.md).

## Connect your AI agent

Create an API key under **Workspace settings → API keys**, then:

```bash
claude mcp add --transport http croquis https://croquis.example.com/mcp \
  --header "Authorization: Bearer crq_…"
```

Or run it locally in any MCP client:

```json
{ "mcpServers": { "croquis": { "command": "npx", "args": ["-y", "@croquis/mcp"],
  "env": { "CROQUIS_URL": "https://croquis.example.com", "CROQUIS_API_KEY": "crq_…" } } } }
```

Then ask: *"Fix the open feedback on the Northwind project."* The built-in `fix-open-feedback` prompt walks the agent through finding each comment's element from its page URL and selector, changing the code and calling `croquis_report_fix` with the commit — which moves the comment to *in review* for the client to confirm. See the [MCP guide](docs/mcp.md).

## API

Everything in the dashboard is available over a documented REST API: OpenAPI 3.1 at `/api/v1/openapi.json`, an interactive reference at `/api/docs`, RFC 9457 errors and cursor pagination. A typed client is included:

```ts
import { CroquisClient } from '@croquis/client';

const croquis = new CroquisClient({ baseUrl: 'https://croquis.example.com', apiKey: process.env.CROQUIS_API_KEY });
const { data } = await croquis.comments.list(projectId, { status: ['open'], sort: 'priority' });
```

Webhooks follow [Standard Webhooks](https://www.standardwebhooks.com) and are delivered through a transactional outbox with retries. See the [API guide](docs/api.md).

## Compared to hosted feedback tools

| | Hosted visual-feedback SaaS | Croquis |
|---|---|---|
| Where your clients' work lives | the vendor's cloud | your Cloudflare account |
| Pricing | per seat or per project | free and open source (a hosted beta is planned) |
| Scope | review | sitemap → content → review on the same pages |
| Guests | often need accounts or seats | review links, no account |
| AI agents | integrations vary | MCP server (stdio and remote) with a report-a-fix loop |
| Customisation | settings | fork it — MIT widget, AGPL server |

## Documentation

| | |
|---|---|
| [Self-hosting](docs/self-hosting.md) | Deploy, configure, upgrade, back up |
| [Widget](docs/widget.md) | Installation, modes, masking, single-page apps |
| [MCP](docs/mcp.md) | Connecting agents, tools, prompts, safety |
| [API](docs/api.md) | Authentication, conventions, webhooks, examples |
| [Architecture](ARCHITECTURE.md) | How it fits together |
| [Data model](docs/data-model/README.md) | ER diagrams and data dictionary |
| [Decisions](docs/adr/README.md) | Architecture decision records |
| [Security](SECURITY.md) | Threat model and reporting |
| [使い方ガイド（日本語）](docs/usage.ja.md) | チームとクライアントの使い方 |

## Development

```bash
pnpm install && pnpm build
cp .dev.vars.example .dev.vars          # set AUTH_SECRET and ADMIN_TOKEN
pnpm --filter @croquis/api migrate:local
pnpm dev:api                            # http://localhost:8787
```

Tests run the API inside workerd with real D1 and R2 bindings (`pnpm test`), and a Playwright suite drives the whole review loop in a browser (`pnpm e2e`). Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Roadmap

- OAuth for remote MCP clients
- Backlog and Chatwork integrations
- Annotation tools on screenshots, video capture
- Figma and design-file review
- Croquis Cloud general availability

## License

Croquis is split so you can embed its client pieces anywhere ([ADR 0008](docs/adr/0008-license-split.md)):

| Package | License |
|---|---|
| `packages/api`, `packages/dashboard` (the server) | [AGPL-3.0-or-later](LICENSE) |
| `packages/widget`, `packages/mcp`, `packages/client`, `packages/shared`, `packages/tokens` | [MIT](packages/widget/LICENSE) |

Third-party components are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
