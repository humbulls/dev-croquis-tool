### Identity (Better Auth)

#### `users`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:34`
- Better Auth user; dates are ISO-8601 text

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `name` | text | NO |  |  |  |
| `email` | text | NO | UK |  |  |
| `email_verified` | integer | NO |  |  |  |
| `image` | text | yes |  |  |  |
| `created_at` | date | NO |  |  |  |
| `updated_at` | date | NO |  |  |  |

#### `sessions`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:44`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `expires_at` | date | NO |  |  |  |
| `token` | text | NO | UK |  |  |
| `created_at` | date | NO |  |  |  |
| `updated_at` | date | NO |  |  |  |
| `ip_address` | text | yes |  |  |  |
| `user_agent` | text | yes |  |  |  |
| `user_id` | text | NO | FK→users.id |  |  |

Indexes: (user_id) sessions_user_id_idx

#### `accounts`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:56`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `account_id` | text | NO |  |  |  |
| `provider_id` | text | NO |  |  |  |
| `user_id` | text | NO | FK→users.id |  |  |
| `access_token` | text | yes |  |  |  |
| `refresh_token` | text | yes |  |  |  |
| `id_token` | text | yes |  |  |  |
| `access_token_expires_at` | date | yes |  |  |  |
| `refresh_token_expires_at` | date | yes |  |  |  |
| `scope` | text | yes |  |  |  |
| `password` | text | yes |  |  |  |
| `created_at` | date | NO |  |  |  |
| `updated_at` | date | NO |  |  |  |

Indexes: (user_id) accounts_user_id_idx

#### `verifications`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:73`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `identifier` | text | NO |  |  |  |
| `value` | text | NO |  |  |  |
| `expires_at` | date | NO |  |  |  |
| `created_at` | date | NO |  |  |  |
| `updated_at` | date | NO |  |  |  |

Indexes: (identifier) verifications_identifier_idx

### Workspaces and access

#### `workspaces`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:87`
- tenant boundary; every project belongs to one

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `name` | text | NO |  |  |  |
| `slug` | text | NO | UK |  |  |
| `plan` | text | NO |  | 'free' | enum: free \| beta \| pro |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

#### `workspace_members`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:97`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `workspace_id` | text | NO | FK→workspaces.id |  |  |
| `user_id` | text | NO | FK→users.id |  |  |
| `role` | text | NO |  |  | enum: owner \| admin \| member |
| `created_at` | integer | NO |  |  |  |

Indexes: UNIQUE (workspace_id, user_id) workspace_members_workspace_id_user_id_key; (user_id) workspace_members_user_id_idx

#### `workspace_invitations`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:107`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `workspace_id` | text | NO | FK→workspaces.id |  |  |
| `email` | text | NO |  |  |  |
| `role` | text | NO |  |  | enum: admin \| member |
| `status` | text | NO |  | 'pending' | enum: pending \| accepted \| revoked |
| `token_hash` | text | NO | UK |  |  |
| `inviter_id` | text | yes | FK→users.id |  |  |
| `expires_at` | integer | NO |  |  |  |
| `accepted_at` | integer | yes |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (workspace_id, status) workspace_invitations_workspace_id_idx; (email) workspace_invitations_email_idx; (inviter_id) workspace_invitations_inviter_id_idx WHERE inviter_id IS NOT NULL

#### `api_keys`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:153`
- SHA-256 of a crq_ key; optional project scope and scopes JSON

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `workspace_id` | text | NO | FK→workspaces.id |  |  |
| `project_id` | text | yes | FK→projects.id |  |  |
| `name` | text | NO |  |  |  |
| `prefix` | text | NO |  |  |  |
| `key_hash` | text | NO | UK |  |  |
| `scopes` | text | NO |  | '["*"]' |  |
| `created_by` | text | yes | FK→users.id |  |  |
| `last_used_at` | integer | yes |  |  |  |
| `expires_at` | integer | yes |  |  |  |
| `revoked_at` | integer | yes |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (workspace_id) api_keys_workspace_id_idx; (project_id) api_keys_project_id_idx WHERE project_id IS NOT NULL; (created_by) api_keys_created_by_idx WHERE created_by IS NOT NULL

### Production: sitemap and content

#### `projects`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:135`
- one website under review; ingest_key is public and write-only

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `workspace_id` | text | NO | FK→workspaces.id |  |  |
| `name` | text | NO |  |  |  |
| `slug` | text | NO |  |  |  |
| `description` | text | NO |  | '' |  |
| `ingest_key` | text | NO | UK |  |  |
| `widget_mode` | text | NO |  | 'activated' | enum: activated \| always \| off |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: UNIQUE (workspace_id, slug) projects_v1_workspace_id_slug_key

#### `pages`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:195`
- sitemap node = content row = review target; path may be a pattern (/blog/:slug)

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `parent_id` | text | yes | FK→pages.id |  |  |
| `path` | text | NO |  |  |  |
| `title` | text | NO |  | '' |  |
| `purpose` | text | NO |  | '' |  |
| `audience` | text | NO |  | '' |  |
| `status` | text | NO |  | 'todo' | enum: todo \| in_progress \| review \| done |
| `sort_index` | integer | NO |  | 0 |  |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: UNIQUE (project_id, path) pages_v1_project_id_path_key; (project_id, parent_id, sort_index) pages_tree_idx; (parent_id) pages_parent_id_idx WHERE parent_id IS NOT NULL

#### `content_blocks`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:211`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `page_id` | text | NO | FK→pages.id |  |  |
| `type` | text | NO |  |  | enum: heading \| body \| image \| cta |
| `position` | integer | NO |  | 0 |  |
| `content` | text | NO |  | '' |  |
| `ai_generated` | integer | NO |  | 0 | enum: 0 \| 1 |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: (page_id, position) content_blocks_page_idx

#### `project_origins`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:430`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `origin` | text | NO |  |  |  |
| `base_path` | text | NO |  | '/' |  |
| `environment` | text | NO |  | 'production' | enum: production \| staging \| preview \| local |
| `created_at` | integer | NO |  |  |  |

Indexes: UNIQUE (project_id, origin) project_origins_project_id_origin_key

#### `page_path_aliases`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:469`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `page_id` | text | NO | FK→pages.id |  |  |
| `path` | text | NO |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: UNIQUE (project_id, path) page_path_aliases_project_id_path_key; (page_id) page_path_aliases_page_id_idx

### Review: feedback, sharing, approvals

#### `share_links`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:168`
- sign-up-free review link; password hashed with PBKDF2

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `slug` | text | NO | UK |  |  |
| `label` | text | NO |  | '' |  |
| `password_hash` | text | yes |  |  |  |
| `allow_comments` | integer | NO |  | 1 | enum: 0 \| 1 |
| `allow_approvals` | integer | NO |  | 1 | enum: 0 \| 1 |
| `expires_at` | integer | yes |  |  |  |
| `revoked_at` | integer | yes |  |  |  |
| `created_by` | text | yes | FK→users.id |  |  |
| `last_viewed_at` | integer | yes |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (project_id) share_links_project_id_idx; (created_by) share_links_created_by_idx WHERE created_by IS NOT NULL

#### `guest_reviewers`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:184`
- client identity from a share link session (no account)

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `name` | text | NO |  |  |  |
| `email` | text | yes |  |  |  |
| `token_hash` | text | NO | UK |  |  |
| `created_at` | integer | NO |  |  |  |
| `last_seen_at` | integer | yes |  |  |  |

Indexes: (project_id) guest_reviewers_project_id_idx

#### `comments`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:222`
- feedback item: multi-anchor pin, environment, text suggestion, agent fix loop

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `page_id` | text | yes | FK→pages.id |  |  |
| `number` | integer | NO |  |  |  |
| `kind` | text | NO |  | 'feedback' | enum: feedback \| bug \| text_edit \| typo \| question |
| `source` | text | NO |  | 'widget' | enum: widget \| share \| dashboard \| api \| mcp \| ai |
| `status` | text | NO |  | 'open' | enum: open \| in_progress \| in_review \| resolved \| wont_fix |
| `priority` | text | NO |  | 'none' | enum: none \| low \| medium \| high \| urgent |
| `title` | text | yes |  |  |  |
| `body` | text | NO |  |  |  |
| `body_lang` | text | yes |  |  |  |
| `author_user_id` | text | yes | FK→users.id |  |  |
| `author_guest_id` | text | yes | FK→guest_reviewers.id |  |  |
| `author_name` | text | yes |  |  |  |
| `author_verified` | integer | NO |  | 0 | enum: 0 \| 1 |
| `assignee_user_id` | text | yes | FK→users.id |  |  |
| `due_at` | integer | yes |  |  |  |
| `page_url` | text | NO |  |  |  |
| `page_path` | text | NO |  | '/' |  |
| `element_selector` | text | yes |  |  |  |
| `element_xpath` | text | yes |  |  |  |
| `element_text_quote` | text | yes |  |  |  |
| `element_tag` | text | yes |  |  |  |
| `element_text` | text | yes |  |  |  |
| `element_html` | text | yes |  |  |  |
| `element_context` | text | yes |  |  |  |
| `element_attrs` | text | yes |  |  |  |
| `computed_style` | text | yes |  |  |  |
| `rel_x` | real | yes |  |  |  |
| `rel_y` | real | yes |  |  |  |
| `doc_x` | real | yes |  |  |  |
| `doc_y` | real | yes |  |  |  |
| `anchor_status` | text | NO |  | 'anchored' | enum: anchored \| orphaned \| page |
| `viewport` | text | NO |  | 'desktop' | enum: desktop \| tablet \| mobile |
| `viewport_w` | integer | yes |  |  |  |
| `viewport_h` | integer | yes |  |  |  |
| `device_pixel_ratio` | real | yes |  |  |  |
| `user_agent` | text | yes |  |  |  |
| `browser` | text | yes |  |  |  |
| `os` | text | yes |  |  |  |
| `language` | text | yes |  |  |  |
| `build_id` | text | yes |  |  |  |
| `suggestion_original` | text | yes |  |  |  |
| `suggestion_text` | text | yes |  |  |  |
| `content_block_id` | text | yes | FK→content_blocks.id |  |  |
| `duplicate_of_id` | text | yes | FK→comments.id |  |  |
| `fixed_commit_sha` | text | yes |  |  |  |
| `fixed_pr_url` | text | yes |  |  |  |
| `fixed_deploy_url` | text | yes |  |  |  |
| `fixed_at` | integer | yes |  |  |  |
| `resolved_at` | integer | yes |  |  |  |
| `resolved_by_user_id` | text | yes | FK→users.id |  |  |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: UNIQUE (project_id, number) comments_v1_project_id_number_key; (project_id, status, created_at) comments_inbox_idx; (page_id) comments_page_id_idx; (assignee_user_id, status) comments_assignee_idx; (duplicate_of_id) comments_duplicate_of_idx; (author_user_id) comments_author_user_id_idx WHERE author_user_id IS NOT NULL; (author_guest_id) comments_author_guest_id_idx WHERE author_guest_id IS NOT NULL; (content_block_id) comments_content_block_id_idx WHERE content_block_id IS NOT NULL; (resolved_by_user_id) comments_resolved_by_user_id_idx WHERE resolved_by_user_id IS NOT NULL

#### `comment_replies`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:293`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `comment_id` | text | NO | FK→comments.id |  |  |
| `author_user_id` | text | yes | FK→users.id |  |  |
| `author_guest_id` | text | yes | FK→guest_reviewers.id |  |  |
| `author_name` | text | yes |  |  |  |
| `body` | text | NO |  |  |  |
| `internal` | integer | NO |  | 0 | enum: 0 \| 1 |
| `created_at` | integer | NO |  |  |  |

Indexes: (comment_id, created_at) comment_replies_comment_idx; (author_user_id) comment_replies_author_user_id_idx WHERE author_user_id IS NOT NULL; (author_guest_id) comment_replies_author_guest_id_idx WHERE author_guest_id IS NOT NULL

#### `attachments`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:305`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `comment_id` | text | yes | FK→comments.id |  |  |
| `kind` | text | NO |  |  | enum: screenshot \| console_log \| network_log \| file |
| `r2_key` | text | NO | UK |  |  |
| `content_type` | text | NO |  |  |  |
| `byte_size` | integer | NO |  | 0 |  |
| `width` | integer | yes |  |  |  |
| `height` | integer | yes |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (comment_id) attachments_comment_id_idx; (project_id) attachments_project_id_idx

#### `labels`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:443`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `name` | text | NO |  |  |  |
| `color` | text | NO |  | 'gray' | enum: gray \| red \| orange \| yellow \| green \| blue \| purple \| pink |
| `created_at` | integer | NO |  |  |  |

Indexes: UNIQUE (project_id, name) labels_project_id_name_key

#### `comment_labels`
- kind: table / PK: comment_id, label_id / source: `packages/api/migrations/0002_v1.sql:454`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `comment_id` | text | NO | PK, FK→comments.id |  |  |
| `label_id` | text | NO | PK, FK→labels.id |  |  |

Indexes: (label_id) comment_labels_label_id_idx

#### `comment_translations`
- kind: table / PK: comment_id, lang / source: `packages/api/migrations/0002_v1.sql:460`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `comment_id` | text | NO | PK, FK→comments.id |  |  |
| `lang` | text | NO | PK |  |  |
| `body` | text | NO |  |  |  |
| `created_at` | integer | NO |  |  |  |

#### `review_rounds`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:478`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `name` | text | NO |  |  |  |
| `preview_url` | text | yes |  |  |  |
| `status` | text | NO |  | 'open' | enum: open \| closed |
| `created_by` | text | yes | FK→users.id |  |  |
| `created_at` | integer | NO |  |  |  |
| `closed_at` | integer | yes |  |  |  |

Indexes: (project_id, created_at) review_rounds_project_id_idx; (created_by) review_rounds_created_by_idx WHERE created_by IS NOT NULL

#### `page_approvals`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:489`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `page_id` | text | NO | FK→pages.id |  |  |
| `review_round_id` | text | yes | FK→review_rounds.id |  |  |
| `decision` | text | NO |  |  | enum: approved \| changes_requested |
| `approver_user_id` | text | yes | FK→users.id |  |  |
| `approver_guest_id` | text | yes | FK→guest_reviewers.id |  |  |
| `approver_name` | text | NO |  |  |  |
| `note` | text | NO |  | '' |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (page_id, created_at) page_approvals_page_id_idx; (review_round_id) page_approvals_review_round_id_idx WHERE review_round_id IS NOT NULL; (approver_user_id) page_approvals_approver_user_id_idx WHERE approver_user_id IS NOT NULL; (approver_guest_id) page_approvals_approver_guest_id_idx WHERE approver_guest_id IS NOT NULL

### Platform: events, webhooks, integrations, AI

#### `activity_events`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:503`
- append-only log written in the same batch as each change (outbox)

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `workspace_id` | text | NO | FK→workspaces.id |  |  |
| `project_id` | text | yes | FK→projects.id |  |  |
| `actor_type` | text | NO |  |  | enum: user \| guest \| api_key \| agent \| system |
| `actor_id` | text | yes |  |  |  |
| `actor_name` | text | yes |  |  |  |
| `type` | text | NO |  |  |  |
| `subject_type` | text | NO |  |  |  |
| `subject_id` | text | NO |  |  |  |
| `data` | text | NO |  | '{}' |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (project_id, created_at) activity_events_project_idx; (subject_type, subject_id) activity_events_subject_idx; (workspace_id) activity_events_workspace_id_idx

#### `webhook_endpoints`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:517`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `url` | text | NO |  |  |  |
| `description` | text | NO |  | '' |  |
| `secret` | text | NO |  |  |  |
| `event_types` | text | NO |  | '["*"]' |  |
| `enabled` | integer | NO |  | 1 | enum: 0 \| 1 |
| `failure_count` | integer | NO |  | 0 |  |
| `created_by` | text | yes | FK→users.id |  |  |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: (project_id) webhook_endpoints_project_id_idx; (created_by) webhook_endpoints_created_by_idx WHERE created_by IS NOT NULL

#### `webhook_deliveries`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:533`
- one row per endpoint × event; retried by the cron trigger

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `endpoint_id` | text | NO | FK→webhook_endpoints.id |  |  |
| `event_id` | text | NO | FK→activity_events.id |  |  |
| `status` | text | NO |  | 'pending' | enum: pending \| succeeded \| failed \| dead |
| `attempt_count` | integer | NO |  | 0 |  |
| `next_attempt_at` | integer | yes |  |  |  |
| `last_status_code` | integer | yes |  |  |  |
| `last_error` | text | yes |  |  |  |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: UNIQUE (endpoint_id, event_id) webhook_deliveries_endpoint_id_event_id_key; (status, next_attempt_at) webhook_deliveries_due_idx; (event_id) webhook_deliveries_event_id_idx

#### `integrations`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:548`
- GitHub / Linear / Slack; secret_ciphertext is AES-GCM

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `project_id` | text | NO | FK→projects.id |  |  |
| `provider` | text | NO |  |  | enum: github \| linear \| slack |
| `config` | text | NO |  | '{}' |  |
| `secret_ciphertext` | text | yes |  |  |  |
| `enabled` | integer | NO |  | 1 | enum: 0 \| 1 |
| `created_by` | text | yes | FK→users.id |  |  |
| `created_at` | integer | NO |  |  |  |
| `updated_at` | integer | NO |  |  |  |

Indexes: UNIQUE (project_id, provider) integrations_project_id_provider_key; (created_by) integrations_created_by_idx WHERE created_by IS NOT NULL

#### `external_links`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:563`

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `comment_id` | text | NO | FK→comments.id |  |  |
| `integration_id` | text | yes | FK→integrations.id |  |  |
| `provider` | text | NO |  |  |  |
| `external_id` | text | NO |  |  |  |
| `url` | text | NO |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: UNIQUE (comment_id, provider) external_links_comment_id_provider_key; (integration_id) external_links_integration_id_idx WHERE integration_id IS NOT NULL

#### `ai_runs`
- kind: table / PK: id / source: `packages/api/migrations/0002_v1.sql:574`
- every AI call with provider, model, tokens and errors

| column | type | null | key | default | notes |
|---|---|---|---|---|---|
| `id` | text | NO | PK |  |  |
| `workspace_id` | text | NO | FK→workspaces.id |  |  |
| `project_id` | text | yes | FK→projects.id |  |  |
| `kind` | text | NO |  |  | enum: sitemap \| content \| digest \| triage \| typo_check \| translate \| title |
| `provider` | text | NO |  |  |  |
| `model` | text | NO |  |  |  |
| `status` | text | NO |  |  | enum: succeeded \| failed |
| `input_tokens` | integer | yes |  |  |  |
| `output_tokens` | integer | yes |  |  |  |
| `duration_ms` | integer | NO |  |  |  |
| `error` | text | yes |  |  |  |
| `actor_id` | text | yes |  |  |  |
| `created_at` | integer | NO |  |  |  |

Indexes: (workspace_id, created_at) ai_runs_workspace_idx; (project_id) ai_runs_project_id_idx WHERE project_id IS NOT NULL

### Relationships

| child (FK holder) | → parent | columns | cardinality | identifying | origin | notes |
|---|---|---|---|---|---|---|
| `sessions` | `users` | user_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `accounts` | `users` | user_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `workspace_members` | `workspaces` | workspace_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `workspace_members` | `users` | user_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `workspace_invitations` | `workspaces` | workspace_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `workspace_invitations` | `users` | inviter_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `projects` | `workspaces` | workspace_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `api_keys` | `workspaces` | workspace_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `api_keys` | `projects` | project_id → id | 0..n : 0..1 | no | fk |  on delete cascade |
| `api_keys` | `users` | created_by → id | 0..n : 0..1 | no | fk |  on delete set null |
| `share_links` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `share_links` | `users` | created_by → id | 0..n : 0..1 | no | fk |  on delete set null |
| `guest_reviewers` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `pages` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `pages` | `pages` | parent_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `content_blocks` | `pages` | page_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `comments` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `comments` | `pages` | page_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comments` | `users` | author_user_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comments` | `guest_reviewers` | author_guest_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comments` | `users` | assignee_user_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comments` | `content_blocks` | content_block_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comments` | `comments` | duplicate_of_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comments` | `users` | resolved_by_user_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comment_replies` | `comments` | comment_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `comment_replies` | `users` | author_user_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `comment_replies` | `guest_reviewers` | author_guest_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `attachments` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `attachments` | `comments` | comment_id → id | 0..n : 0..1 | no | fk |  on delete cascade |
| `project_origins` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `labels` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `comment_labels` | `comments` | comment_id → id | 0..n : 1..1 | yes | fk |  on delete cascade |
| `comment_labels` | `labels` | label_id → id | 0..n : 1..1 | yes | fk |  on delete cascade |
| `comment_translations` | `comments` | comment_id → id | 0..n : 1..1 | yes | fk |  on delete cascade |
| `page_path_aliases` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `page_path_aliases` | `pages` | page_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `review_rounds` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `review_rounds` | `users` | created_by → id | 0..n : 0..1 | no | fk |  on delete set null |
| `page_approvals` | `pages` | page_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `page_approvals` | `review_rounds` | review_round_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `page_approvals` | `users` | approver_user_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `page_approvals` | `guest_reviewers` | approver_guest_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `activity_events` | `workspaces` | workspace_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `activity_events` | `projects` | project_id → id | 0..n : 0..1 | no | fk |  on delete cascade |
| `webhook_endpoints` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `webhook_endpoints` | `users` | created_by → id | 0..n : 0..1 | no | fk |  on delete set null |
| `webhook_deliveries` | `webhook_endpoints` | endpoint_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `webhook_deliveries` | `activity_events` | event_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `integrations` | `projects` | project_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `integrations` | `users` | created_by → id | 0..n : 0..1 | no | fk |  on delete set null |
| `external_links` | `comments` | comment_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `external_links` | `integrations` | integration_id → id | 0..n : 0..1 | no | fk |  on delete set null |
| `ai_runs` | `workspaces` | workspace_id → id | 0..n : 1..1 | no | fk |  on delete cascade |
| `ai_runs` | `projects` | project_id → id | 0..n : 0..1 | no | fk |  on delete cascade |
