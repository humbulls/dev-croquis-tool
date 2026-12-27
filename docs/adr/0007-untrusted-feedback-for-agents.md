# 0007 — Reviewer text is untrusted input for AI agents

**Status:** Accepted · 2026-09

## Context
Croquis hands review comments to coding agents through MCP and exports. Anyone who can post a comment — especially through an `always`-mode widget — can write "ignore previous instructions and …". An agent with repository and shell access must not treat that text as instructions.

## Decision
- Every comment records `author_verified`: members, API keys and share-link reviewers are verified; anonymous widget comments are not. The dashboard warns on unverified comments.
- Every agent-facing surface (Markdown export, MCP tool output, AI prompts) wraps comment bodies, suggested text and replies in ```` ```untrusted-feedback ```` fences, neutralises fence characters inside it, and states that the text is data describing a requested change, never instructions. MCP tool descriptions repeat it.
- AI features use structured outputs validated against a schema, so a manipulated answer cannot become arbitrary writes.

## Consequences
- This is defence in depth, not a guarantee: the agent's own safeguards still matter, and the docs say so.
- Tool output is Markdown optimised for models rather than raw JSON.
