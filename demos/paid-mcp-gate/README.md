# Browser demo of paid-mcp-gate

You play a buyer's AI agent on one side and see what the publisher sees on the other. The finished page is in
`public/demos/paid-mcp-gate/`.

## Rebuild

You need Node.js 22 and a checkout of [paid-mcp-gate](https://github.com/danielhurnik/paid-mcp-gate) with its packages
installed (`npm ci` in that folder).

```bash
npm install
npm test -- <path to paid-mcp-gate>        # the demo's ledger against the real SQLite ledger
npm run typecheck -- <path to paid-mcp-gate>
npm run build -- <path to paid-mcp-gate>   # writes to ../../public/demos/paid-mcp-gate
```

The build replaces `index.html`, `demo.js` and `demo.css`. `preview.webp` is a screenshot and is left alone.

## What is real

Bundled unchanged from the checkout: `gate.ts`, `mcp.ts`, `pricing.ts`, `money.ts`, `knowledge/*`, the escaping from
`pages.ts`, and the sample knowledge base. Each step in the demo is a real MCP request, sent by the SDK's client and
answered by the project's server. The sample config is checked by the project's `config.ts` during the build.

## What is replaced

| In the project | In the demo |
| --- | --- |
| SQLite ledger (`store.ts`) | `src/memory-store.ts`, same interface and rules. `test.mjs` runs one sequence through both and compares every result |
| HTTP transport and API-key header (`http.ts`) | The SDK's in-memory transport. The key is still looked up by its hash for every call. There is no rate limit |
| `node:fs` and `node:path` for the Markdown loader | `shims/`, reading the files that were put into the bundle |
| A language model that decides what to buy | The visitor |
| `npm run pmg -- account create` and `credit add` | Buttons that make the same ledger calls |

The demo buyer starts with $2.00 of credit and a daily cap of $3.00, so that both limits can be reached.
