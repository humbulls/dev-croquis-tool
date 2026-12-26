# 0006 — Multi-anchor pins that survive redeploys

**Status:** Accepted · 2026-09

## Context
A pin stored as one CSS selector breaks as soon as a class name or the DOM structure changes, which happens on every redeploy of a site under review. Orphaned pins are the most common complaint about visual feedback tools.

## Decision
The widget stores several independent anchors: a CSS selector built from stable attributes (ids that do not look generated, `data-testid`, `name`, `aria-label`, non-hashed classes), an XPath, the element's text (or the selected text), plus the click position inside the element and in the document. Re-finding tries selector → XPath → text search, and only trusts a selector or XPath hit when the element still contains the quoted text. Anything else falls back to the document position and is drawn as an orphan.

## Consequences
- Pins survive class renames, reordering and most layout changes.
- The stored text doubles as context for developers and agents ("the element that says 'Buy now'").
- A pin can move if the same text appears earlier on the page; the element text makes that visible in review.
