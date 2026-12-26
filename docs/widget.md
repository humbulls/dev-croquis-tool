# Widget

The widget is a ~16 kB (gzip) script that renders inside a shadow root, so it cannot break your site's styles and your styles cannot break it.

## Install

Copy the snippet from **Project settings → Widget** and put it before `</body>` on every page:

```html
<script src="https://croquis.example.com/widget.js" data-croquis-key="ing_…" defer></script>
```

Then add the site's URL under **Allowed sites** — the widget only accepts feedback from registered origins (with none registered it accepts any origin).

| Attribute | Purpose |
|---|---|
| `data-croquis-key` | The project's ingest key (public, write-only). Required. |
| `data-croquis-api` | Croquis origin, if different from where `widget.js` is served. |
| `data-croquis-lang` | `en` or `ja`; defaults to the page's `lang` / the browser language. |
| `data-croquis-build` | A deploy identifier recorded with each comment (or `<meta name="croquis-build" content="…">`). |

Tag managers can set `window.CroquisWidget = { ingestKey, apiUrl, lang, buildId }` instead.

## Visibility modes

| Mode | Who sees the widget | Identity |
|---|---|---|
| **Activated** (default) | Only people who open the site through a site link (`https://your-site/?croquis=<slug>`). The session is remembered on that site. | Named reviewer, verified |
| **Always** | Every visitor | Optional name, marked unverified |
| **Off** | Nobody | — |

Copy a site link from **Share & review → More → Copy site link**.

## What reviewers can do

- **Comment** (button or <kbd>C</kbd>): click an element, describe the change, choose feedback / bug / question. <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Enter</kbd> sends, <kbd>Esc</kbd> cancels. *Comment on the whole page* is always available.
- **Suggest new text**: the current text is prefilled (or the text they selected); the suggestion becomes a text-edit comment linked to the page's content block.
- **Attach a screenshot** of the viewport with the element outlined (the capture script loads only when needed).
- **See pins** of the current page and reply to threads (review-link sessions only).

## What is captured

| Data | Notes |
|---|---|
| Page URL | the full address, **including the query string and fragment**; visible to members and share-link guests and included in exports, MCP output and linked issues |
| Anchors | CSS selector from stable attributes, XPath, element text, click position |
| Context | nearest heading, tag, trimmed `outerHTML`, attributes (no `style`/event handlers), a few computed styles |
| Environment | viewport size, device pixel ratio, user agent, language, build id |
| Diagnostics | the last 50 console errors/warnings and failed requests — method, URL without query string, status, duration. Never bodies or headers. |
| Screenshot | JPEG of the viewport |

### Privacy controls

```html
<input type="password">                     <!-- always blanked in screenshots -->
<div data-croquis-mask>…</div>               <!-- blanked in screenshots; wrap images in it -->
<section data-croquis-ignore>…</section>     <!-- cannot be selected for comments -->
```

These attributes do not filter the context above: a comment on a surrounding element can still include the text and `outerHTML` of a masked or ignored region. Don't embed the widget on pages that render secrets into the DOM.

The page URL is stored as is, so that it can reopen the same page state. Don't collect feedback on URLs whose query string or fragment contains tokens or personal data.

## Single-page apps

The widget follows `history.pushState` / `replaceState` / `popstate`: pins are re-fetched when the URL changes and repositioned on scroll and resize. Pages are matched by path, so `/blog/:slug`-style sitemap pages collect comments from every post.

## Content Security Policy

Allow the Croquis origin in `script-src` and `connect-src`. Screenshots also need `data:` (to capture) and the Croquis origin (to show them in threads) in `img-src`. The widget styles itself with inline `<style>` elements, so a `style-src` without `'unsafe-inline'` leaves it unstyled:

```
script-src 'self' https://croquis.example.com; connect-src 'self' https://croquis.example.com; img-src 'self' data: https://croquis.example.com; style-src 'self' 'unsafe-inline'
```

## Pin stability

A pin is re-found by selector, then XPath, then text; selector and XPath hits are only trusted when the element still contains the recorded text. If nothing matches, the pin falls back to its document position and is drawn dashed. Adding `data-testid` or `data-croquis-id` attributes to key elements makes pins bullet-proof.
