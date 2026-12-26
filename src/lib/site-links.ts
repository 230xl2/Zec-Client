/**
 * Project links shown in the sidebar and footer.
 * A link with `href: null` renders as a labelled placeholder that is not clickable.
 * Replace null with the real URL once the owner provides it.
 */
export type SiteLink = { id: string; label: string; href: string | null };

export const SITE_LINKS: SiteLink[] = [
  { id: "github", label: "GitHub", href: "https://github.com/230xl2/Zec-Client" },
  { id: "x", label: "X / Twitter", href: "https://x.com/230xl2" },
];

/** The public agent endpoint on the published site: no login, public Zcash data only. */
export const MCP_ENDPOINT = "https://zecclient.fun/mcp";
