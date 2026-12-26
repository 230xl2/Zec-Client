import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { BLOSSOM_HEIGHT } from "@/lib/zcash-halving";
import { fetchZcashStats } from "@/lib/zcash-stats";
import { supplyStatus } from "@/lib/zcash-supply";

export default defineTool({
  name: "zcash_supply",
  title: "Zcash supply issued",
  description:
    "How much ZEC the block reward schedule has issued so far, how much of the 21 million cap is left, the daily issuance and the yearly inflation rate. Computed from the schedule at the live height unless one is given.",
  inputSchema: {
    height: z
      .number()
      .int()
      .min(BLOSSOM_HEIGHT)
      .optional()
      .describe("A block height to compute from instead of the live height."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ height }) => {
    const status = supplyStatus(height ?? (await fetchZcashStats()).height);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(status, null, 2) }],
      structuredContent: { supply: { ...status } },
    };
  },
});
