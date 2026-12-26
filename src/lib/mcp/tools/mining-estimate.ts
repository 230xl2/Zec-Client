import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fetchZcashStats } from "@/lib/zcash-stats";
import { estimateMining } from "@/lib/zcash-mining";

export default defineTool({
  name: "zcash_mining_estimate",
  title: "Estimate Zcash mining earnings",
  description:
    "Estimates the expected ZEC and dollars per day for a given Equihash hashrate against the live network hashrate, block reward and price. Assumes the 75-second block target and the 80% miner share; ignores transaction fees, pool fees and power costs.",
  inputSchema: {
    hashrate_sols: z.number().positive().describe("Your hashrate in solutions per second (Sol/s)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ hashrate_sols }) => {
    const stats = await fetchZcashStats();
    let estimate;
    try {
      estimate = estimateMining({
        hashrate: hashrate_sols,
        networkHashrate: stats.hashrate,
        height: stats.height,
        priceUsd: stats.priceUsd,
      });
    } catch (error) {
      throw new ToolError(error instanceof Error ? error.message : "The estimate could not be computed.");
    }
    const result = { ...estimate, networkHashrate: stats.hashrate, height: stats.height };
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      structuredContent: { estimate: result },
    };
  },
});
