<p align="center">
  <img src="docs/images/logo.png" alt="Zec Client logo" width="120" />
</p>

# Zec Client | An independent take on Zcash

An independent, code-led Zcash toolkit: inspect public mainnet data, check address formats, explore blocks and transactions, estimate transaction fees, convert amounts, track the halving, and expose read-only tools to AI agents through MCP.

![Zec Client banner — gold dithered key artwork](docs/images/banner.png)

[Website](https://zecclient.fun) · [GitHub](https://github.com/230xl2/Zec-Client) · [X](https://x.com/230xl2)

```
CA: E6LZCrWqJTCG9ap3hFe956PRNkMgZ2Jyx2Btx3fBpump
```

## What is included

- **Client** (`/client`): fetch recent Zcash headers and check consecutive heights and reported hashes against their compact difficulty targets.
- **Shield** (`/shield`): locally decode and classify Zcash addresses, including supported transparent and shielded formats. Website checks do not send addresses to Blockchair.
- **Scan** (`/scan`): look up a block by height or hash, or a transaction by hash, using public Blockchair data.
- **Fee** (`/fee`): estimate the conventional transaction fee under ZIP 317 (5,000 zatoshis per logical action, minimum two actions) from the number of transparent, Sapling and Orchard parts, shown in ZEC, zatoshis and dollars at the live price. Computed locally in `src/lib/zcash-fee.ts`.
- **Convert** (`/convert`): convert between ZEC, zatoshis and US dollars at the live market price.
- **Halving** (`/halving`): the current block reward, the blocks left until the next halving and an estimated date at the 75-second block target, from the live block height.
- **MCP console** (`/mcp-console`): construct and run JSON-RPC tool requests in the browser.
- **Public MCP endpoint** (`/mcp`): read-only tools for external agents; no login is required.
- Separate overview, tool directory, network telemetry, how-it-works and roadmap pages, plus desktop and mobile navigation and dark/light themes.

**Status:** this is a web toolkit and an early full-node project, not a complete Zcash node, wallet, custody service or consensus verifier. Header checks do not verify Equihash, all consensus rules or shielded proofs. Shield does not make payments or verify shielded proofs. The fee estimator assumes standard-size transparent inputs and outputs and does not account for the padding a wallet may add; the halving date is an estimate. Development milestones and code sketches describe planned work, not finished protocol implementations. This project is independent and does not claim official Zcash affiliation.

## Run locally

Install [Bun](https://bun.sh) (a current release) and a current Node.js LTS version for tooling.

```sh
git clone https://github.com/230xl2/Zec-Client.git
cd Zec-Client
bun install --frozen-lockfile
bun run dev
```

Use the local URL printed by Vite. To request the same port used in the Lovable preview:

```sh
bun run dev -- --port 8080
```

There are no app-owned accounts or database setup requirements. Public Blockchair reads require internet access; the keyless API is subject to rate limits. Web fonts are loaded from Google Fonts. The exported images are served locally from `public/media/`.

## Checks and production build

```sh
bun run test -- --maxWorkers=2
bun run build
```

The project uses React 19, TypeScript, TanStack Start and TanStack Router, Vite, Tailwind CSS 4, TanStack Query and `@lovable.dev/mcp-js`. The existing build configuration targets Cloudflare through Nitro; it is not a static-only site because `/mcp` needs server execution. A GitHub repository stores the source; uploading it does not deploy the website. Hosting outside Lovable requires a compatible server deployment and any hosting-specific configuration. That external deployment has not been verified with this export.

## Live data and caching

Website Blockchair requests run in the browser via `src/lib/blockchair.ts`. Recent responses are reused for 45 seconds, lookups for five minutes; matching in-flight requests are shared. Browser cache entries are persisted locally, and a failed refresh can return the last saved answer. Network telemetry displays when data was fetched and indicates stale saved figures. MCP uses the same cache wrapper server-side, with per-worker memory rather than a shared persistent cache. Availability and freshness depend on Blockchair.

## Connect an MCP client

For local development, configure a client that supports Streamable HTTP with the endpoint `http://localhost:8080/mcp` (adjust the port if needed). On a deployed server, use `https://YOUR-HOST/mcp`. The endpoint needs no API key or login and offers:

| Tool | Action |
| --- | --- |
| `zcash_network_stats` | Read public Zcash network statistics |
| `zcash_recent_headers` | Read recent headers and basic target/order checks |
| `zcash_check_address` | Decode and classify an address |
| `zcash_lookup` | Look up a public block or transaction |
| `zcash_estimate_fee` | Estimate the ZIP 317 conventional fee for a transaction shape |
| `zcash_next_halving` | Current block reward, next halving height and estimated date |

`/mcp` is the agent endpoint; `/mcp-console` is the human-facing page. The plugin generates MCP routes from `src/lib/mcp/index.ts`; change tool definitions there and under `src/lib/mcp/tools/`, not the generated route. Addresses submitted by an external client reach the MCP server for classification; the website's local Shield check stays in the browser.

## Project layout

```text
src/components/site/   Shared navigation, branding and tool panels
src/components/ui/     UI primitives
src/lib/               Zcash logic, cache and project links
src/lib/mcp/           Public MCP tool definitions
src/routes/            Page routes and generated MCP endpoint
src/test/              Tests
src/styles.css         Design tokens and global styles
public/media/          Local copies of exported artwork
docs/images/           README logo and banner
```

Asset pointer imports are preserved, with their `url` fields changed in this export to `/media/...`. Every pointer's original media is included locally, including previous unused artwork, so the package does not depend on Lovable's asset proxy to display images. This export does not change the running Lovable project's asset configuration.

## Upload this ZIP to your GitHub repository

1. Extract `Zec-Client-source_v2.zip` on your computer.
2. Open `https://github.com/230xl2/Zec-Client` and choose **Add file → Upload files**.
3. Upload the **contents** of the extracted `Zec-Client` folder, not the ZIP or an extra enclosing folder. Keep `src`, `public`, `docs`, `package.json`, `bun.lock` and the configuration files at the repository root.
4. Commit the upload. For a large upload, use Git or GitHub Desktop instead of the browser uploader.

Existing repository files are not automatically removed by uploading matching names. Review any old files before merging the source. This archive has no `.git` history, installed dependencies, build output, credentials or private workspace metadata. It includes hidden source formatting files and `.gitignore`; enable hidden-file visibility if your file picker hides them. No repository upload or Git sync connection was performed for you.

## Links and license

GitHub and X links are configured in `src/lib/site-links.ts`.

No project license has been selected or added. Choose a license before inviting unrestricted reuse; dependencies retain their own licenses. The logo was supplied by the owner, and the banner reuses the site's generated dithered key artwork.
