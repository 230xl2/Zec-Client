export type ToolInfo = {
  id: "client" | "shield" | "scan" | "mcp";
  path: "/client" | "/shield" | "/scan" | "/mcp-console";
  name: string;
  body: string;
  status: string;
};

export const TOOL_BY_ID = {
  client: {
    id: "client",
    path: "/client",
    name: "Zec Client",
    body: "An independent Zcash full node, still in design. Today it pulls the newest block headers and checks their order and proof-of-work target right here.",
    status: "Header check works now · full node at stage M0",
  },
  shield: {
    id: "shield",
    path: "/shield",
    name: "Zec Shield",
    body: "Paste any Zcash address to see whether it is valid and whether payments to it are private or public. Verifying shielded proofs comes later.",
    status: "Address check works now · proof checks planned",
  },
  scan: {
    id: "scan",
    path: "/scan",
    name: "Zec Scan",
    body: "Look up any block or transaction on Zcash mainnet, and see how much value moved into or out of the shielded pools.",
    status: "Lookup works now",
  },
  mcp: {
    id: "mcp",
    path: "/mcp-console",
    name: "Zec MCP",
    body: "The same tools, shaped for AI agents. Pick a tool, see the exact request an agent would send, and run it.",
    status: "Console works now · /mcp endpoint live after publish",
  },
} satisfies Record<string, ToolInfo>;

export const TOOLS: ToolInfo[] = Object.values(TOOL_BY_ID);
