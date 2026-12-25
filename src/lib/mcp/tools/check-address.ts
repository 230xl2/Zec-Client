import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { inspectAddress } from "@/lib/zcash-address";

export default defineTool({
  name: "zcash_check_address",
  title: "Check a Zcash address",
  description:
    "Says whether a Zcash address is valid, which pool it belongs to (transparent, Sapling, Sprout or unified) and whether it is mainnet or testnet. Decoded locally; the address is never broadcast.",
  inputSchema: {
    address: z.string().min(1).describe("The Zcash address to inspect."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ address }) => {
    const report = await inspectAddress(address);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(report, null, 2) }],
      structuredContent: { report: { ...report } },
    };
  },
});
