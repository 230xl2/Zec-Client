import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fetchZcashStats } from "@/lib/zcash-stats";
import { estimateMining, miningProfit } from "@/lib/zcash-mining";

export default defineTool({
  name: "zcash_mining_estimate",
  title: "Estimate Zcash mining earnings",
  description:
    "Estimates the expected ZEC and dollars per day for a given Equihash hashrate against the live network hashrate, block reward and price. Assumes the 75-second block target and the 80% miner share, and ignores transaction fees. Give a pool fee, power draw and electricity price to also get earnings after those costs.",
  inputSchema: {
    hashrate_sols: z.number().positive().describe("Your hashrate in solutions per second (Sol/s)."),
    pool_fee_percent: z.number().min(0).max(100).optional().describe("Share of earnings the mining pool keeps, in percent."),
    power_watts: z.number().min(0).optional().describe("Power drawn by the mining hardware, in watts."),
    usd_per_kwh: z.number().min(0).optional().describe("Electricity price in US dollars per kilowatt-hour."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ hashrate_sols, pool_fee_percent, power_watts, usd_per_kwh }) => {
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
    const afterCosts = miningProfit(estimate, stats.priceUsd, {
      ...(pool_fee_percent === undefined ? {} : { poolFeePercent: pool_fee_percent }),
      ...(power_watts === undefined ? {} : { powerWatts: power_watts }),
      ...(usd_per_kwh === undefined ? {} : { usdPerKwh: usd_per_kwh }),
    });
    const result = { ...estimate, afterCosts, networkHashrate: stats.hashrate, height: stats.height };
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      structuredContent: { estimate: result },
    };
  },
});
