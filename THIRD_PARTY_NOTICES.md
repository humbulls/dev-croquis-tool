# Third-party notices

Croquis is built on open-source software. The shipped bundles include code from the projects below; each keeps its own license. Full dependency licenses are in each package's `node_modules/*/LICENSE` after `pnpm install`.

| Project | License | Where it ships |
|---|---|---|
| [Lucide](https://lucide.dev) icons (`lucide-preact`, and icon paths in the widget) | ISC | dashboard, widget |
| [modern-screenshot](https://github.com/qq15725/modern-screenshot) | MIT | `widget-capture.js` |
| [Preact](https://preactjs.com), `@preact/signals`, `preact-iso` | MIT | dashboard |
| [Hono](https://hono.dev), `@hono/zod-openapi` | MIT | Worker |
| [Better Auth](https://www.better-auth.com) | MIT | Worker |
| [Zod](https://zod.dev) | MIT | Worker, MCP server |
| [Scalar API Reference](https://github.com/scalar/scalar) | MIT | Worker (`/api/docs`) |
| [Model Context Protocol TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) | MIT | MCP server |
