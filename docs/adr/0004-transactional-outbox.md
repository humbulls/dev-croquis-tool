# 0004 — Transactional outbox for events and webhooks

**Status:** Accepted · 2026-09

## Context
Webhooks and Slack notifications must describe changes that really happened, exactly once from the receiver's point of view. Firing HTTP calls inline can notify about a change that later fails, or lose the notification if the Worker is evicted.

## Decision
Every mutation goes through a `UnitOfWork` that writes the change, an `activity_events` row and one `webhook_deliveries` row per matching endpoint in the same D1 batch. After commit the Worker attempts delivery in `waitUntil`; the cron trigger retries failures on a schedule of roughly a day, then marks them dead. Deliveries follow [Standard Webhooks](https://www.standardwebhooks.com) (`webhook-id` = event id, HMAC-SHA256 signature). An endpoint is disabled after repeated failures or a `410 Gone`.

## Consequences
- The activity log and webhooks can never disagree with the data.
- Receivers de-duplicate by `webhook-id`; retries are safe.
- No Cloudflare Queues dependency; delivery latency after a failure is bounded by the cron interval.
- Slack notifications are best-effort (sent after commit, not retried) — they are informational.
