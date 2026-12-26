<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All live Zcash data (network figures, headers, block and transaction lookups) is fetched in the browser from the public Blockchair API through `src/lib/blockchair.ts`, not on the server. Why: the keyless API is rate-limited per IP, and server requests would share one. Every read goes through the cache in that file (`blockchairCached`), which reuses recent answers and falls back to the last saved one when a refresh fails.
- Tool logic (address decoding, header checks, lookups, MCP tool list) is plain TypeScript in `src/lib/`, tested in `src/test/`; `src/components/site/Toolbench.tsx` and `CalcPanels.tsx` only render it. Why: the MCP console and the tool panels share one implementation.
- The public MCP server lives in `src/lib/mcp/` (one `defineTool` per file, registered in `index.ts`); its tools reuse the `src/lib/` logic and call Blockchair from the server, where `blockchairCached` still caches per worker instance. Why: external AI agents cannot use the browser console; no login because only public Zcash data is returned. The `/mcp` route is plugin-generated — never hand-write it.
- Project links live in `src/lib/site-links.ts`; a link with `href: null` renders as a non-clickable placeholder. Why: real URLs are swapped in at one place.
- Site sections live in `src/components/site/`; colors and fonts are tokens in `src/styles.css`.
