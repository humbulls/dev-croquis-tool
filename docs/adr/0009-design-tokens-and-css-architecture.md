# 0009 — Design tokens, ITCSS and BEM; no hardcoded values

**Status:** Accepted · 2026-09

## Context
The same visual language appears in the dashboard, the share viewer and the widget, which renders inside other people's websites. Hardcoded colours and sizes drift, make dark mode a rewrite and leak into host pages.

## Decision
- Design values live in W3C DTCG token files (`packages/tokens`): primitives, semantic tokens and dark overrides. A dependency-free generator emits `--cq-*` custom properties; the dark theme follows `prefers-color-scheme` and can be forced with `data-theme`.
- CSS follows ITCSS layers (`@layer generic, elements, objects, components, utilities`) with BEM names (`.o-*` objects, `.c-*` components, `.u-*` utilities, `is-*` states).
- `pnpm check:tokens` fails CI on raw colours or lengths in component CSS. The widget renders in a shadow root and namespaces every token.

## Consequences
- Theming (dark mode, a future white-label) is a token change.
- Contributors must add a token instead of a literal — slower once, consistent forever.
