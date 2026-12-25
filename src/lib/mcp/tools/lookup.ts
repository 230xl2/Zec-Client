import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { lookup } from "@/lib/zcash-chain";

export default defineTool({
  name: "zcash_lookup",
  title: "Look up a Zcash block or transaction",
  description:
    "Looks up a Zcash mainnet block by height, or a block or transaction by its 64-character ID, including shielded pool value movement.",
  inputSchema: {
    query: z.string().min(1).describe("A block height, or a 64-character block or transaction ID."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ query }) => {
    const result = await lookup(query);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      structuredContent: { result: { ...result } },
    };
  },
});
