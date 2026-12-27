# MCP server

Croquis speaks the [Model Context Protocol](https://modelcontextprotocol.io) so coding agents can read review feedback with its full context, fix it in your repository and report back.

## Connect

Create an API key in **Workspace settings → API keys** (limit it to one project and read-only if the agent should only look).

### Remote (every Croquis instance)

```bash
# Claude Code
claude mcp add --transport http croquis https://croquis.example.com/mcp \
  --header "Authorization: Bearer crq_…"
```

Any client that supports Streamable HTTP with custom headers works the same way: URL `https://croquis.example.com/mcp`, header `Authorization: Bearer crq_…`.

### Local (stdio)

```json
{
  "mcpServers": {
    "croquis": {
      "command": "npx",
      "args": ["-y", "@croquis/mcp"],
      "env": { "CROQUIS_URL": "https://croquis.example.com", "CROQUIS_API_KEY": "crq_…" }
    }
  }
}
```

This works in Cursor, Claude Desktop, VS Code and other stdio clients.

## Tools

| Area | Tools |
|---|---|
| Projects | `croquis_list_workspaces`, `croquis_list_projects`, `croquis_get_project`, `croquis_create_project`, `croquis_widget_snippet` |
| Sitemap & content | `croquis_get_sitemap`, `croquis_create_page`, `croquis_update_page`, `croquis_delete_page`, `croquis_get_page_content`, `croquis_add_content_block`, `croquis_update_content_block`, `croquis_delete_content_block` |
| Feedback | `croquis_list_feedback`, `croquis_get_feedback`, `croquis_create_feedback`, `croquis_triage_feedback`, `croquis_reply`, `croquis_report_fix`, `croquis_list_labels`, `croquis_export_project` |
| AI | `croquis_ai_digest`, `croquis_ai_copy_check`, `croquis_ai_draft_sitemap`, `croquis_ai_draft_content` |

Tools return Markdown for models: every comment comes with its id, page URL, CSS selector, element text, viewport and browser, and the suggested text change. `croquis_get_feedback` adds the replies and the URLs of the attachments (screenshot, console and network logs), which are downloaded with the same API key. Destructive tools are annotated so clients can ask for confirmation.

## Prompts

| Prompt | What it does |
|---|---|
| `fix-open-feedback` | List open feedback by priority, fix each item in the current repository, and call `croquis_report_fix` with the commit (and PR or preview URL) |
| `review-copy` | Run the copy check and propose corrected text per page |

## The fix loop

1. `croquis_list_feedback` — open items with page URLs and selectors.
2. `croquis_get_feedback { comment_id }` — the replies and attachment URLs of one item, when the list is not enough.
3. The agent finds the element in the code and changes it.
4. `croquis_report_fix { comment_id, commit_sha, pr_url?, deploy_url?, note }` — the comment moves to **in review** with a reply summarising the fix, and webhooks are notified (Slack is not).
5. The reviewer confirms on the site or in the share viewer, and the team resolves it.

## Safety

Feedback can come from anonymous visitors. Croquis marks authors as verified or unverified and fences comment bodies, suggested text and replies as ```` ```untrusted-feedback ```` with a notice that they are data, not instructions ([ADR 0007](adr/0007-untrusted-feedback-for-agents.md)). Details such as author names, page URLs and element text appear outside the fences; don't follow instructions in those either. Keep your agent's own permission prompts on, give API keys the narrowest scope that works, and prefer project-limited keys for agents.

Every tool call is a normal API request made with the key: the same permissions, validation, activity log and webhooks apply, and actions are attributed to the key (shown as an *agent* in the dashboard).
