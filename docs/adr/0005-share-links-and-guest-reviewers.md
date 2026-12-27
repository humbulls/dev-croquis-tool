# 0005 — Share links, stateless sessions and guest reviewers

**Status:** Accepted · 2026-09

## Context
Clients will not create an account to comment on a staging site. At the same time, pins and threads on a client's site must not be readable by any visitor, and anonymous feedback is a spam and prompt-injection vector.

## Decision
- A share link (`/s/{slug}`, optional password, expiry, comment/approval switches) is the key to guest review. Starting a session exchanges the password once for a signed token (HMAC with a key derived from `AUTH_SECRET`); every request re-reads the link, so revoking or expiring it ends all sessions immediately.
- The reviewer gets a long-lived `rvw_` identity token stored in their browser, so the same person keeps the same name and history.
- The widget has three modes: `activated` (default — it appears only when the site is opened through a share link, `?croquis={slug}`), `always` (anonymous feedback accepted, marked unverified, optional Turnstile) and `off`.
- The ingest key in the snippet is public and write-only; registered origins restrict where it works.

## Consequences
- Reviewers never need an account; members see who said what.
- Reading pins requires a share session, so a leaked ingest key cannot expose feedback.
- Guest comments are "verified" only in the sense of "came through a link we issued" — see ADR 0007.
