import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { checkHeaders, fetchRecentHeaders } from "@/lib/zcash-chain";

export default defineTool({
  name: "zcash_recent_headers",
  title: "Recent Zcash block headers",
  description:
    "The latest Zcash mainnet block headers, with proof-of-work target and continuity checks.",
  inputSchema: {
    count: z.number().int().min(1).max(20).default(5).describe("How many recent headers to fetch (1-20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ count }) => {
    const headers = await fetchRecentHeaders(count);
    const checks = checkHeaders(headers);
    const result = { checks, headers };
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      structuredContent: {
        checks: { ...checks },
        headers: headers.map((header) => ({ ...header })),
      },
    };
  },
});
