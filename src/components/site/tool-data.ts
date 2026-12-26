export type ToolInfo = {
  id: "client" | "shield" | "scan" | "fee" | "convert" | "halving" | "mcp";
  path: "/client" | "/shield" | "/scan" | "/fee" | "/convert" | "/halving" | "/mcp-console";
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
  fee: {
    id: "fee",
    path: "/fee",
    name: "Zec Fee",
    body: "Estimate what a Zcash transaction should pay. Enter how many transparent, Sapling and Orchard parts it has and see the standard fee in ZEC and dollars.",
    status: "Estimator works now · ZIP 317 fee rule",
  },
  convert: {
    id: "convert",
    path: "/convert",
    name: "Zec Convert",
    body: "Convert between ZEC, zatoshis and US dollars at the live market price.",
    status: "Converter works now",
  },
  halving: {
    id: "halving",
    path: "/halving",
    name: "Zec Halving",
    body: "See the current block reward, how many blocks are left until it halves, and roughly when that will happen.",
    status: "Countdown works now · live block height",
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
