# Data model

Croquis stores everything in one Cloudflare D1 (SQLite) database; screenshots and captured logs live in R2 under `attachments/<project_id>/`. This page is generated from the migrations in [`packages/api/migrations`](../../packages/api/migrations) and curated by [`overlay.yaml`](overlay.yaml).

| | |
|---|---|
| Tables | 29 in five subject areas |
| Keys | UUID text primary keys; human-friendly per-project comment numbers (`#42`) |
| Time | epoch milliseconds (`INTEGER`); Better Auth tables use ISO-8601 text |
| Integrity | foreign keys enforced by D1 with `ON DELETE CASCADE / SET NULL`; objects in R2 are deleted in code |
| Tenancy | every query is scoped through `projects.workspace_id` and the caller's membership or API key |
| Files | [dictionary.md](dictionary.md) (every column), [schema.dbml](schema.dbml) (dbdiagram.io), [viewer.html](viewer.html) (interactive: open locally, drag tables, click to see neighbours) |

## Overview

Keys only; join tables collapsed.

```mermaid
erDiagram
    direction LR
    users {
        text id PK
        text email UK "NOT NULL"
    }
    sessions {
        text id PK
        text token UK "NOT NULL"
        text user_id FK "NOT NULL"
    }
    accounts {
        text id PK
        text user_id FK "NOT NULL"
    }
    verifications {
        text id PK
    }
    workspaces {
        text id PK
        text slug UK "NOT NULL"
    }
    workspace_members {
        text id PK
        text workspace_id FK "NOT NULL"
        text user_id FK "NOT NULL"
    }
    workspace_invitations {
        text id PK
        text workspace_id FK "NOT NULL"
        text token_hash UK "NOT NULL"
        text inviter_id FK
    }
    projects {
        text id PK
        text workspace_id FK "NOT NULL"
        text ingest_key UK "NOT NULL"
    }
    api_keys {
        text id PK
        text workspace_id FK "NOT NULL"
        text project_id FK
        text key_hash UK "NOT NULL"
    }
    share_links {
        text id PK
        text project_id FK "NOT NULL"
        text slug UK "NOT NULL"
    }
    guest_reviewers {
        text id PK
        text project_id FK "NOT NULL"
        text token_hash UK "NOT NULL"
    }
    pages {
        text id PK
        text project_id FK "NOT NULL"
        text parent_id FK
    }
    content_blocks {
        text id PK
        text page_id FK "NOT NULL"
    }
    comments {
        text id PK
        text project_id FK "NOT NULL"
        text page_id FK
        text author_user_id FK
        text author_guest_id FK
        text assignee_user_id FK
        text content_block_id FK
        text duplicate_of_id FK
        text resolved_by_user_id FK
    }
    comment_replies {
        text id PK
        text comment_id FK "NOT NULL"
        text author_user_id FK
        text author_guest_id FK
    }
    attachments {
        text id PK
        text project_id FK "NOT NULL"
        text comment_id FK
        text r2_key UK "NOT NULL"
    }
    project_origins {
        text id PK
        text project_id FK "NOT NULL"
    }
    labels {
        text id PK
        text project_id FK "NOT NULL"
    }
    comment_translations {
        text comment_id PK, FK
        text lang PK
    }
    page_path_aliases {
        text id PK
        text project_id FK "NOT NULL"
        text page_id FK "NOT NULL"
    }
    review_rounds {
        text id PK
        text project_id FK "NOT NULL"
    }
    page_approvals {
        text id PK
        text page_id FK "NOT NULL"
        text review_round_id FK
        text approver_user_id FK
        text approver_guest_id FK
    }
    activity_events {
        text id PK
        text workspace_id FK "NOT NULL"
        text project_id FK
    }
    webhook_endpoints {
        text id PK
        text project_id FK "NOT NULL"
    }
    webhook_deliveries {
        text id PK
        text endpoint_id FK "NOT NULL"
        text event_id FK "NOT NULL"
    }
    integrations {
        text id PK
        text project_id FK "NOT NULL"
    }
    external_links {
        text id PK
        text comment_id FK "NOT NULL"
        text integration_id FK
    }
    ai_runs {
        text id PK
        text workspace_id FK "NOT NULL"
        text project_id FK
    }
    users ||..o{ sessions : "user_id"
    users ||..o{ accounts : "user_id"
    workspaces ||..o{ workspace_members : "workspace_id"
    users ||..o{ workspace_members : "user_id"
    workspaces ||..o{ workspace_invitations : "workspace_id"
    users |o..o{ workspace_invitations : "inviter_id"
    workspaces ||..o{ projects : "workspace_id"
    workspaces ||..o{ api_keys : "workspace_id"
    projects |o..o{ api_keys : "project_id"
    users |o..o{ api_keys : "created_by"
    projects ||..o{ share_links : "project_id"
    users |o..o{ share_links : "created_by"
    projects ||..o{ guest_reviewers : "project_id"
    projects ||..o{ pages : "project_id"
    pages |o..o{ pages : "parent_id"
    pages ||..o{ content_blocks : "page_id"
    projects ||..o{ comments : "project_id"
    pages |o..o{ comments : "page_id"
    users |o..o{ comments : "author_user_id"
    guest_reviewers |o..o{ comments : "author_guest_id"
    users |o..o{ comments : "assignee_user_id"
    content_blocks |o..o{ comments : "content_block_id"
    comments |o..o{ comments : "duplicate_of_id"
    users |o..o{ comments : "resolved_by_user_id"
    comments ||..o{ comment_replies : "comment_id"
    users |o..o{ comment_replies : "author_user_id"
    guest_reviewers |o..o{ comment_replies : "author_guest_id"
    projects ||..o{ attachments : "project_id"
    comments |o..o{ attachments : "comment_id"
    projects ||..o{ project_origins : "project_id"
    projects ||..o{ labels : "project_id"
    comments ||--o{ comment_translations : "comment_id"
    projects ||..o{ page_path_aliases : "project_id"
    pages ||..o{ page_path_aliases : "page_id"
    projects ||..o{ review_rounds : "project_id"
    users |o..o{ review_rounds : "created_by"
    pages ||..o{ page_approvals : "page_id"
    review_rounds |o..o{ page_approvals : "review_round_id"
    users |o..o{ page_approvals : "approver_user_id"
    guest_reviewers |o..o{ page_approvals : "approver_guest_id"
    workspaces ||..o{ activity_events : "workspace_id"
    projects |o..o{ activity_events : "project_id"
    projects ||..o{ webhook_endpoints : "project_id"
    users |o..o{ webhook_endpoints : "created_by"
    webhook_endpoints ||..o{ webhook_deliveries : "endpoint_id"
    activity_events ||..o{ webhook_deliveries : "event_id"
    projects ||..o{ integrations : "project_id"
    users |o..o{ integrations : "created_by"
    comments ||..o{ external_links : "comment_id"
    integrations |o..o{ external_links : "integration_id"
    workspaces ||..o{ ai_runs : "workspace_id"
    projects |o..o{ ai_runs : "project_id"
    labels }o..o{ comments : "via comment_labels"
```

## Identity

Better Auth owns these four tables (users, sessions, accounts, verifications). Croquis maps them onto snake_case columns; their timestamps are ISO-8601 text, every other table uses epoch milliseconds.

```mermaid
erDiagram
    users {
        text id PK
        text name "NOT NULL"
        text email UK "NOT NULL"
        integer email_verified "NOT NULL"
        text image
        date created_at "NOT NULL"
        date updated_at "NOT NULL"
    }
    sessions {
        text id PK
        date expires_at "NOT NULL"
        text token UK "NOT NULL"
        date created_at "NOT NULL"
        date updated_at "NOT NULL"
        text ip_address
        text user_agent
        text user_id FK "NOT NULL"
    }
    accounts {
        text id PK
        text account_id "NOT NULL"
        text provider_id "NOT NULL"
        text user_id FK "NOT NULL"
        text access_token
        text refresh_token
        text id_token
        date access_token_expires_at
        date refresh_token_expires_at
        text scope
        text password
        date created_at "NOT NULL"
        date updated_at "NOT NULL"
    }
    verifications {
        text id PK
        text identifier "NOT NULL"
        text value "NOT NULL"
        date expires_at "NOT NULL"
        date created_at "NOT NULL"
        date updated_at "NOT NULL"
    }
    users ||..o{ sessions : "user_id"
    users ||..o{ accounts : "user_id"
```

## Workspaces and access

A workspace is the tenant boundary. Members have one role (owner, admin, member). API keys belong to a workspace and can be limited to one project and a set of scopes; only their SHA-256 is stored. Invitations store the SHA-256 of the link token.

```mermaid
erDiagram
    workspaces {
        text id PK
        text name "NOT NULL"
        text slug UK "NOT NULL"
        text plan "enum: free|beta|pro; NOT NULL; default 'free'"
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    workspace_members {
        text id PK
        text workspace_id FK "NOT NULL"
        text user_id FK "NOT NULL"
        text role "enum: owner|admin|member; NOT NULL"
        integer created_at "NOT NULL"
    }
    workspace_invitations {
        text id PK
        text workspace_id FK "NOT NULL"
        text email "NOT NULL"
        text role "enum: admin|member; NOT NULL"
        text status "enum: pending|accepted|revoked; NOT NULL; default 'pending'"
        text token_hash UK "NOT NULL"
        text inviter_id FK
        integer expires_at "NOT NULL"
        integer accepted_at
        integer created_at "NOT NULL"
    }
    api_keys {
        text id PK
        text workspace_id FK "NOT NULL"
        text project_id FK
        text name "NOT NULL"
        text prefix "NOT NULL"
        text key_hash UK "NOT NULL"
        text scopes "NOT NULL; default '['*']'"
        text created_by FK
        integer last_used_at
        integer expires_at
        integer revoked_at
        integer created_at "NOT NULL"
    }
    workspaces ||..o{ workspace_members : "workspace_id"
    workspaces ||..o{ workspace_invitations : "workspace_id"
    workspaces ||..o{ api_keys : "workspace_id"
```

## Production: sitemap and content

A project is one website. Its pages form a tree (`parent_id`) and are simultaneously sitemap nodes, content rows and review targets. `path` may be a pattern such as `/blog/:slug`. Origins list where the widget may run and how a URL maps to a page path; aliases remember URL → page decisions made in the inbox.

```mermaid
erDiagram
    projects {
        text id PK
        text workspace_id FK "NOT NULL"
        text name "NOT NULL"
        text slug "NOT NULL"
        text description "NOT NULL; default ''"
        text ingest_key UK "NOT NULL"
        text widget_mode "enum: activated|always|off; NOT NULL; default 'activated'"
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    pages {
        text id PK
        text project_id FK "NOT NULL"
        text parent_id FK
        text path "NOT NULL"
        text title "NOT NULL; default ''"
        text purpose "NOT NULL; default ''"
        text audience "NOT NULL; default ''"
        text status "enum: todo|in_progress|review|done; NOT NULL; default 'todo'"
        integer sort_index "NOT NULL; default 0"
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    content_blocks {
        text id PK
        text page_id FK "NOT NULL"
        text type "enum: heading|body|image|cta; NOT NULL"
        integer position "NOT NULL; default 0"
        text content "NOT NULL; default ''"
        integer ai_generated "enum: 0|1; NOT NULL; default 0"
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    project_origins {
        text id PK
        text project_id FK "NOT NULL"
        text origin "NOT NULL"
        text base_path "NOT NULL; default '/'"
        text environment "enum: production|staging|preview|local; NOT NULL; default 'production'"
        integer created_at "NOT NULL"
    }
    page_path_aliases {
        text id PK
        text project_id FK "NOT NULL"
        text page_id FK "NOT NULL"
        text path "NOT NULL"
        integer created_at "NOT NULL"
    }
    projects ||..o{ pages : "project_id"
    pages |o..o{ pages : "parent_id"
    pages ||..o{ content_blocks : "page_id"
    projects ||..o{ project_origins : "project_id"
    projects ||..o{ page_path_aliases : "project_id"
    pages ||..o{ page_path_aliases : "page_id"
```

## Review: feedback, sharing, approvals

A comment carries several independent anchors (selector, XPath, text quote, click position), the reviewer's environment, an optional text suggestion linked to a content block, and the fix reported by an agent. Guests are identified per project through share links; their comments are marked verified, anonymous widget comments are not.

```mermaid
erDiagram
    share_links {
        text id PK
        text project_id FK "NOT NULL"
        text slug UK "NOT NULL"
        text label "NOT NULL; default ''"
        text password_hash
        integer allow_comments "enum: 0|1; NOT NULL; default 1"
        integer allow_approvals "enum: 0|1; NOT NULL; default 1"
        integer expires_at
        integer revoked_at
        text created_by FK
        integer last_viewed_at
        integer created_at "NOT NULL"
    }
    guest_reviewers {
        text id PK
        text project_id FK "NOT NULL"
        text name "NOT NULL"
        text email
        text token_hash UK "NOT NULL"
        integer created_at "NOT NULL"
        integer last_seen_at
    }
    comments {
        text id PK
        text project_id FK "NOT NULL"
        text page_id FK
        integer number "NOT NULL"
        text kind "enum: feedback|bug|text_edit|typo|question; NOT NULL; default 'feedback'"
        text source "enum: widget|share|dashboard|api|mcp|ai; NOT NULL; default 'widget'"
        text status "enum: open|in_progress|in_review|resolved|wont_fix; NOT NULL; default 'open'"
        text priority "enum: none|low|medium|high|urgent; NOT NULL; default 'none'"
        text title
        text body "NOT NULL"
        text body_lang
        text author_user_id FK
        text author_guest_id FK
        text author_name
        integer author_verified "enum: 0|1; NOT NULL; default 0"
        text assignee_user_id FK
        integer due_at
        text page_url "NOT NULL"
        text page_path "NOT NULL; default '/'"
        text element_selector
        text element_xpath
        text element_text_quote
        text element_tag
        text element_text
        text element_html
        text element_context
        text element_attrs
        text computed_style
        real rel_x
        real rel_y
        real doc_x
        real doc_y
        text anchor_status "enum: anchored|orphaned|page; NOT NULL; default 'anchored'"
        text viewport "enum: desktop|tablet|mobile; NOT NULL; default 'desktop'"
        integer viewport_w
        integer viewport_h
        real device_pixel_ratio
        text user_agent
        text browser
        text os
        text language
        text build_id
        text suggestion_original
        text suggestion_text
        text content_block_id FK
        text duplicate_of_id FK
        text fixed_commit_sha
        text fixed_pr_url
        text fixed_deploy_url
        integer fixed_at
        integer resolved_at
        text resolved_by_user_id FK
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    comment_replies {
        text id PK
        text comment_id FK "NOT NULL"
        text author_user_id FK
        text author_guest_id FK
        text author_name
        text body "NOT NULL"
        integer internal "enum: 0|1; NOT NULL; default 0"
        integer created_at "NOT NULL"
    }
    attachments {
        text id PK
        text project_id FK "NOT NULL"
        text comment_id FK
        text kind "enum: screenshot|console_log|network_log|file; NOT NULL"
        text r2_key UK "NOT NULL"
        text content_type "NOT NULL"
        integer byte_size "NOT NULL; default 0"
        integer width
        integer height
        integer created_at "NOT NULL"
    }
    labels {
        text id PK
        text project_id FK "NOT NULL"
        text name "NOT NULL"
        text color "enum: gray|red|orange|yellow|green|blue|purple|pink; NOT NULL; default 'gray'"
        integer created_at "NOT NULL"
    }
    comment_labels {
        text comment_id PK, FK
        text label_id PK, FK
    }
    comment_translations {
        text comment_id PK, FK
        text lang PK
        text body "NOT NULL"
        integer created_at "NOT NULL"
    }
    review_rounds {
        text id PK
        text project_id FK "NOT NULL"
        text name "NOT NULL"
        text preview_url
        text status "enum: open|closed; NOT NULL; default 'open'"
        text created_by FK
        integer created_at "NOT NULL"
        integer closed_at
    }
    page_approvals {
        text id PK
        text page_id FK "NOT NULL"
        text review_round_id FK
        text decision "enum: approved|changes_requested; NOT NULL"
        text approver_user_id FK
        text approver_guest_id FK
        text approver_name "NOT NULL"
        text note "NOT NULL; default ''"
        integer created_at "NOT NULL"
    }
    guest_reviewers |o..o{ comments : "author_guest_id"
    comments |o..o{ comments : "duplicate_of_id"
    comments ||..o{ comment_replies : "comment_id"
    guest_reviewers |o..o{ comment_replies : "author_guest_id"
    comments |o..o{ attachments : "comment_id"
    comments ||--o{ comment_labels : "comment_id"
    labels ||--o{ comment_labels : "label_id"
    comments ||--o{ comment_translations : "comment_id"
    review_rounds |o..o{ page_approvals : "review_round_id"
    guest_reviewers |o..o{ page_approvals : "approver_guest_id"
```

## Platform: events, webhooks, integrations, AI

Every state change writes an activity event in the same D1 batch as the change, together with one pending delivery per matching webhook endpoint (transactional outbox); the cron trigger retries failed deliveries. Integration secrets are AES-GCM encrypted. Each AI call is logged in `ai_runs`.

```mermaid
erDiagram
    activity_events {
        text id PK
        text workspace_id FK "NOT NULL"
        text project_id FK
        text actor_type "enum: user|guest|api_key|agent|system; NOT NULL"
        text actor_id
        text actor_name
        text type "NOT NULL"
        text subject_type "NOT NULL"
        text subject_id "NOT NULL"
        text data "NOT NULL; default '{}'"
        integer created_at "NOT NULL"
    }
    webhook_endpoints {
        text id PK
        text project_id FK "NOT NULL"
        text url "NOT NULL"
        text description "NOT NULL; default ''"
        text secret "NOT NULL"
        text event_types "NOT NULL; default '['*']'"
        integer enabled "enum: 0|1; NOT NULL; default 1"
        integer failure_count "NOT NULL; default 0"
        text created_by FK
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    webhook_deliveries {
        text id PK
        text endpoint_id FK "NOT NULL"
        text event_id FK "NOT NULL"
        text status "enum: pending|succeeded|failed|dead; NOT NULL; default 'pending'"
        integer attempt_count "NOT NULL; default 0"
        integer next_attempt_at
        integer last_status_code
        text last_error
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    integrations {
        text id PK
        text project_id FK "NOT NULL"
        text provider "enum: github|linear|slack; NOT NULL"
        text config "NOT NULL; default '{}'"
        text secret_ciphertext
        integer enabled "enum: 0|1; NOT NULL; default 1"
        text created_by FK
        integer created_at "NOT NULL"
        integer updated_at "NOT NULL"
    }
    external_links {
        text id PK
        text comment_id FK "NOT NULL"
        text integration_id FK
        text provider "NOT NULL"
        text external_id "NOT NULL"
        text url "NOT NULL"
        integer created_at "NOT NULL"
    }
    ai_runs {
        text id PK
        text workspace_id FK "NOT NULL"
        text project_id FK
        text kind "enum: sitemap|content|digest|triage|typo_check|translate|title; NOT NULL"
        text provider "NOT NULL"
        text model "NOT NULL"
        text status "enum: succeeded|failed; NOT NULL"
        integer input_tokens
        integer output_tokens
        integer duration_ms "NOT NULL"
        text error
        text actor_id
        integer created_at "NOT NULL"
    }
    webhook_endpoints ||..o{ webhook_deliveries : "endpoint_id"
    activity_events ||..o{ webhook_deliveries : "event_id"
    integrations |o..o{ external_links : "integration_id"
```

## Design decisions

- **One page = sitemap node = content row = review target.** Feedback, drafts and approvals all hang off `pages`, so "what is left on /pricing?" is one query.
- **Comments are never lost to unknown URLs.** A comment whose URL matches no page keeps `page_id = NULL` (the *unassigned* inbox). Creating a page with a matching path or pattern adopts it; moving it by hand can teach an alias for next time.
- **Multi-anchor pins.** `element_selector` is built from stable attributes, `element_xpath` survives class renames, `element_text_quote` survives restructuring; the widget only trusts a selector hit when the quoted text still matches.
- **Transactional outbox instead of queues.** `activity_events` and `webhook_deliveries` are written in the same batch as the change, so a notification can never describe a change that was rolled back, and nothing is lost if the Worker is evicted before delivery.
- **Prompt-injection boundary in the data.** `comments.author_verified` distinguishes members and identified reviewers from anonymous widget text; exports and MCP tools fence unverified text as untrusted.
- **Migrations preserve data.** `0002_v1.sql` upgrades v0 installs in place (tables rebuilt in three passes because D1 enforces foreign keys during migrations); `test-node/migrations.test.ts` applies every migration to SQLite and checks integrity.

## Open questions from the schema lint

| Finding | Status |
|---|---|
| `activity_events.actor_*`, `subject_*` are polymorphic (type + id), so they cannot be foreign keys | Intended: events outlive the rows they describe |
| `accounts.account_id` / `provider_id`, `external_links.external_id`, `comments.build_id` look like foreign keys | They are identifiers in other systems (OAuth provider, GitHub/Linear, the site's deploy) |
| `verifications` has no relationships | Better Auth stores email/OAuth verification tokens keyed by identifier |

## Keeping it current

The diagrams are generated from the migrations: extract the schema, apply [`overlay.yaml`](overlay.yaml) (subject areas, comments, enum values), lint (missing keys, unindexed foreign keys, polymorphic references), emit Mermaid / dictionary / DBML / the interactive viewer, and render-check every diagram. The lint's unindexed-foreign-key findings are why [`0003_foreign_key_indexes.sql`](../../packages/api/migrations/0003_foreign_key_indexes.sql) exists. Update this folder in the same pull request as any migration.
