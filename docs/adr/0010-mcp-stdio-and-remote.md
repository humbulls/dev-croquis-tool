# 0010 — One MCP tool set over stdio and remote HTTP

**Status:** Accepted · 2026-09

## Context
Agents are the fastest way to act on feedback. Some MCP clients prefer a local stdio server (`npx`), others a remote URL; maintaining two tool sets would drift.

## Decision
The tools and prompts are defined once in `@croquis/mcp` as thin wrappers around `@croquis/client`, returning Markdown. The stdio server (`npx @croquis/mcp`) registers them with the MCP SDK; every Croquis instance also serves them at `/mcp` as stateless Streamable HTTP, dispatching each tool call as an internal API request with the caller's API key. The fix loop is explicit: `croquis_report_fix` records the commit, PR or preview and moves the comment to *in review* for the reviewer to confirm.

## Consequences
- Remote and local clients see identical tools; adding a tool is one definition plus a client method.
- Tool calls go through the normal API, so permissions, validation, events and webhooks apply to agents exactly as to people.
- Remote MCP authenticates with API keys; OAuth for MCP is future work.
