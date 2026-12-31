
## Project rules

- All live Zcash data (network figures, headers, block and transaction lookups) is fetched in the browser from the public Blockchair API through `src/lib/blockchair.ts`, not on the server. Why: the keyless API is rate-limited per IP, and server requests would share one. Every read goes through the cache in that file (`blockchairCached`), which reuses recent answers and falls back to the last saved one when a refresh fails.
- Tool logic (address decoding, header checks, lookups, MCP tool list) is plain TypeScript in `src/lib/`, tested in `src/test/`; `src/components/site/Toolbench.tsx` and `CalcPanels.tsx` only render it. Why: the MCP console and the tool panels share one implementation.
- The public MCP server lives in `src/lib/mcp/` (one `defineTool` per file, registered in `index.ts`); its tools reuse the `src/lib/` logic and call Blockchair from the server, where `blockchairCached` still caches per worker instance. Why: external AI agents cannot use the browser console; no login because only public Zcash data is returned. The `/mcp` route is plugin-generated — never hand-write it.
- Project links live in `src/lib/site-links.ts`; a link with `href: null` renders as a non-clickable placeholder. Why: real URLs are swapped in at one place.
- Site sections live in `src/components/site/`; colors and fonts are tokens and agents in `src/styles.css`.
