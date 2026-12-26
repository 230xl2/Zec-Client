import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { BLOSSOM_HEIGHT, halvingStatus } from "@/lib/zcash-halving";
import { fetchZcashStats } from "@/lib/zcash-stats";

export default defineTool({
  name: "zcash_next_halving",
  title: "Next Zcash halving",
  description:
    "The current Zcash mainnet block reward, the height of the next halving, the blocks remaining and an estimated date at the 75-second block target. Uses the live height unless one is given.",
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
    const status =
      height === undefined
        ? await fetchZcashStats().then((stats) => halvingStatus(stats.height, stats.fetchedAt))
        : halvingStatus(height, Date.now());
    return {
      content: [{ type: "text" as const, text: JSON.stringify(status, null, 2) }],
      structuredContent: { halving: { ...status } },
    };
  },
});
