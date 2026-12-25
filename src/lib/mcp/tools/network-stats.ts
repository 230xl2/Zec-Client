import { defineTool } from "@lovable.dev/mcp-js";
import { fetchZcashStats } from "@/lib/zcash-stats";

export default defineTool({
  name: "zcash_network_stats",
  title: "Zcash network stats",
  description:
    "Current Zcash mainnet height, hashrate, node count, difficulty and price, from the public Blockchair API.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async () => {
    const stats = await fetchZcashStats();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(stats, null, 2) }],
      structuredContent: { stats: { ...stats } },
    };
  },
});
