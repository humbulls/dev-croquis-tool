# 0002 — Better Auth for identity, tenancy in Croquis

**Status:** Accepted · 2026-09

## Context
v0 authenticated with one admin token and per-project tokens, which cannot express teams, roles or audit. Writing password hashing, sessions and OAuth by hand is a liability; adopting a full auth framework's organization model would put half of the permission logic outside our API contract and OpenAPI document.

## Decision
Use [Better Auth](https://www.better-auth.com) only for identity: users, sessions, accounts (email/password, optional GitHub and Google) and verifications, mapped onto snake_case D1 tables. Workspaces, members, invitations and API keys are Croquis tables with Croquis endpoints. Passwords use native PBKDF2 (Web Crypto) because the default scrypt costs too much CPU on Workers. One permission matrix covers member roles and API key scopes. The first owner is created through `/setup`, which requires the operator's `ADMIN_TOKEN`; afterwards sign-up is invite-only unless `SIGNUP_MODE=open`.

## Consequences
- Every authorisation decision is in `security/permissions.ts` and visible in the OpenAPI document.
- Invisible resources return 404, insufficient role or scope 403, so ids cannot be probed.
- API keys (`crq_…`) are hashed, optionally project-limited and scoped; revocation is immediate.
- Better Auth's session cookie cache means a revoked session can live up to five minutes.
