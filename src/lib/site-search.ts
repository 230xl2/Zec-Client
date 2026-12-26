import { parseQuery } from "./zcash-chain";

/** Every page the quick search can jump to. Keep in step with the routes in src/routes. */
export type PagePath =
  | "/"
  | "/tools"
  | "/network"
  | "/how-it-works"
  | "/roadmap"
  | "/whitepaper"
  | "/glossary"
  | "/client"
  | "/shield"
  | "/scan"
  | "/fee"
  | "/convert"
  | "/halving"
  | "/supply"
  | "/mining"
  | "/pay"
  | "/mcp-console";

export type SitePage = { path: PagePath; label: string; group: "Explore" | "Tools"; keywords: string };

export const SITE_PAGES: SitePage[] = [
  { path: "/", label: "Overview", group: "Explore", keywords: "home start ca" },
  { path: "/tools", label: "Tools", group: "Explore", keywords: "all toolkit list" },
  { path: "/network", label: "Network", group: "Explore", keywords: "live stats price hashrate nodes height mempool" },
  { path: "/how-it-works", label: "How it works", group: "Explore", keywords: "design node sync proofs code" },
  { path: "/roadmap", label: "Roadmap", group: "Explore", keywords: "stages plan milestones" },
  { path: "/whitepaper", label: "Whitepaper", group: "Explore", keywords: "paper pdf print document" },
  { path: "/glossary", label: "Glossary", group: "Explore", keywords: "terms words meaning dictionary explain" },
  { path: "/client", label: "Zec Client", group: "Tools", keywords: "headers sync blocks proof of work target" },
  { path: "/shield", label: "Zec Shield", group: "Tools", keywords: "address check valid shielded transparent unified" },
  { path: "/scan", label: "Zec Scan", group: "Tools", keywords: "explorer lookup block transaction txid hash" },
  { path: "/fee", label: "Zec Fee", group: "Tools", keywords: "fees cost zip 317 estimate" },
  { path: "/convert", label: "Zec Convert", group: "Tools", keywords: "converter zatoshi usd dollars price units" },
  { path: "/halving", label: "Zec Halving", group: "Tools", keywords: "countdown reward halvening subsidy" },
  { path: "/supply", label: "Zec Supply", group: "Tools", keywords: "issued coins cap 21 million inflation" },
  { path: "/mining", label: "Zec Mining", group: "Tools", keywords: "miner hashrate profit earnings electricity pool" },
  { path: "/pay", label: "Zec Pay", group: "Tools", keywords: "payment request link qr code memo zip 321 invoice" },
  { path: "/mcp-console", label: "Zec MCP", group: "Tools", keywords: "agents ai console endpoint model context protocol" },
];

/** Pages whose name or keywords contain every word typed. Empty text lists every page. */
export function searchPages(text: string): SitePage[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return SITE_PAGES;
  return SITE_PAGES.filter((page) => {
    const haystack = `${page.label} ${page.keywords}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

/** What Zec Scan should look up when the text is a block height or a 64-character ID; null otherwise. */
export function scanTarget(text: string): number | string | null {
  const parsed = parseQuery(text);
  if (parsed.type === "height") return parsed.height;
  if (parsed.type === "hash") return parsed.hash;
  return null;
}
