-- Index every foreign key column that lacked one.
--
-- SQLite enforces ON DELETE CASCADE / SET NULL by looking up child rows by
-- the FK column; without an index each parent delete scans the whole child
-- table (found by the ER lint in docs/data-model). Sparse, nullable
-- references get partial indexes: `col = ?` implies `col IS NOT NULL`, so the
-- planner still uses them.

CREATE INDEX activity_events_workspace_id_idx ON activity_events (workspace_id);
CREATE INDEX ai_runs_project_id_idx ON ai_runs (project_id) WHERE project_id IS NOT NULL;
CREATE INDEX api_keys_project_id_idx ON api_keys (project_id) WHERE project_id IS NOT NULL;
CREATE INDEX api_keys_created_by_idx ON api_keys (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX attachments_project_id_idx ON attachments (project_id);
CREATE INDEX comment_replies_author_user_id_idx ON comment_replies (author_user_id) WHERE author_user_id IS NOT NULL;
CREATE INDEX comment_replies_author_guest_id_idx ON comment_replies (author_guest_id) WHERE author_guest_id IS NOT NULL;
CREATE INDEX comments_author_user_id_idx ON comments (author_user_id) WHERE author_user_id IS NOT NULL;
CREATE INDEX comments_author_guest_id_idx ON comments (author_guest_id) WHERE author_guest_id IS NOT NULL;
CREATE INDEX comments_content_block_id_idx ON comments (content_block_id) WHERE content_block_id IS NOT NULL;
CREATE INDEX comments_resolved_by_user_id_idx ON comments (resolved_by_user_id) WHERE resolved_by_user_id IS NOT NULL;
CREATE INDEX external_links_integration_id_idx ON external_links (integration_id) WHERE integration_id IS NOT NULL;
CREATE INDEX integrations_created_by_idx ON integrations (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX page_approvals_review_round_id_idx ON page_approvals (review_round_id) WHERE review_round_id IS NOT NULL;
CREATE INDEX page_approvals_approver_user_id_idx ON page_approvals (approver_user_id) WHERE approver_user_id IS NOT NULL;
CREATE INDEX page_approvals_approver_guest_id_idx ON page_approvals (approver_guest_id) WHERE approver_guest_id IS NOT NULL;
CREATE INDEX pages_parent_id_idx ON pages (parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX review_rounds_created_by_idx ON review_rounds (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX share_links_created_by_idx ON share_links (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX webhook_deliveries_event_id_idx ON webhook_deliveries (event_id);
CREATE INDEX webhook_endpoints_created_by_idx ON webhook_endpoints (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX workspace_invitations_inviter_id_idx ON workspace_invitations (inviter_id) WHERE inviter_id IS NOT NULL;
