import { defineMcp } from "@lovable.dev/mcp-js";
import networkStats from "./tools/network-stats";
import recentHeaders from "./tools/recent-headers";
import checkAddress from "./tools/check-address";
import lookupTool from "./tools/lookup";

export default defineMcp({
  name: "zec-client",
  title: "Zec Client",
  version: "0.1.0",
  instructions:
    "Read-only Zcash mainnet tools over public Blockchair data. No login is required and every tool returns only public data. Use zcash_network_stats for live network figures, zcash_recent_headers for headers with proof-of-work checks, zcash_check_address to classify an address locally, and zcash_lookup for blocks and transactions.",
  tools: [networkStats, recentHeaders, checkAddress, lookupTool],
});
