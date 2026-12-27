# Architecture decision records

Short records of decisions that shape Croquis, in the [Nygard format](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): context, decision, consequences. Add one when a change is hard to reverse or surprising to a newcomer; supersede instead of editing an accepted record.

| # | Decision | Status |
|---|---|---|
| [0001](0001-single-cloudflare-worker.md) | One Cloudflare Worker with D1, R2 and static assets | Accepted |
| [0002](0002-identity-with-better-auth.md) | Better Auth for identity, tenancy in Croquis | Accepted |
| [0003](0003-api-conventions.md) | API conventions: OpenAPI from Zod, RFC 9457, cursor pagination | Accepted |
| [0004](0004-transactional-outbox.md) | Transactional outbox for events and webhooks | Accepted |
| [0005](0005-share-links-and-guest-reviewers.md) | Share links, stateless sessions and guest reviewers | Accepted |
| [0006](0006-multi-anchor-pins.md) | Multi-anchor pins that survive redeploys | Accepted |
| [0007](0007-untrusted-feedback-for-agents.md) | Reviewer text is untrusted input for AI agents | Accepted |
| [0008](0008-license-split.md) | AGPL server, MIT embeddable packages | Accepted |
| [0009](0009-design-tokens-and-css-architecture.md) | Design tokens, ITCSS and BEM; no hardcoded values | Accepted |
| [0010](0010-mcp-stdio-and-remote.md) | One MCP tool set over stdio and remote HTTP | Accepted |
