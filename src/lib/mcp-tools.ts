import { fetchZcashStats } from "./zcash-stats";
import { inspectAddress } from "./zcash-address";
import { checkHeaders, fetchRecentHeaders, lookup } from "./zcash-chain";

/** The tools Zec MCP offers, described the way the Model Context Protocol lists them. */
export type McpTool = {
  name: string;
  description: string;
  /** The single text argument a tool takes, when it takes one. */
  argument?: { name: string; description: string; example: string };
  run: (argument: string) => Promise<unknown>;
};

export const MCP_TOOLS: McpTool[] = [
  {
    name: "zcash_network_stats",
    description: "Current Zcash mainnet height, hashrate, node count and price.",
    run: () => fetchZcashStats(),
  },
  {
    name: "zcash_recent_headers",
    description: "The latest block headers, with a proof-of-work target check.",
    run: async () => {
      const headers = await fetchRecentHeaders(5);
      return { checks: checkHeaders(headers), headers };
    },
  },
  {
    name: "zcash_check_address",
    description: "Says whether an address is valid, and whether it is shielded or transparent.",
    argument: {
      name: "address",
      description: "A Zcash address",
      example: "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc",
    },
    run: (address) => inspectAddress(address),
  },
  {
    name: "zcash_lookup",
    description: "Looks up a block by height, or a block or transaction by ID.",
    argument: { name: "query", description: "Block height or 64-character ID", example: "1" },
    run: (query) => lookup(query),
  },
];

export function buildRequest(tool: McpTool, argument: string) {
  return {
    jsonrpc: "2.0" as const,
    id: 1,
    method: "tools/call" as const,
    params: {
      name: tool.name,
      arguments: tool.argument ? { [tool.argument.name]: argument } : {},
    },
  };
}

/** Runs a tool and wraps the outcome in the shape of an MCP tools/call response. */
export async function callTool(tool: McpTool, argument: string) {
  try {
    const result = await tool.run(argument);
    return {
      jsonrpc: "2.0" as const,
      id: 1,
      result: { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }], isError: false },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The tool failed.";
    return {
      jsonrpc: "2.0" as const,
      id: 1,
      result: { content: [{ type: "text" as const, text: message }], isError: true },
    };
  }
}
