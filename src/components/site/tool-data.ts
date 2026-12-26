export type ToolInfo = {
  id: "client" | "shield" | "scan" | "fee" | "convert" | "halving" | "supply" | "mining" | "pay" | "mcp";
  path: "/client" | "/shield" | "/scan" | "/fee" | "/convert" | "/halving" | "/supply" | "/mining" | "/pay" | "/mcp-console";
  name: string;
  body: string;
  status: string;
};

export const TOOL_BY_ID = {
  client: {
    id: "client",
    path: "/client",
    name: "Zec Client",
    body: "An independent Zcash full node, still in design. Today it pulls the newest block headers and checks their order, timing and proof-of-work target right here.",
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
  supply: {
    id: "supply",
    path: "/supply",
    name: "Zec Supply",
    body: "See how much ZEC exists so far, how much of the 21 million cap is left to be mined, and how fast new coins are being created.",
    status: "Supply count works now · live block height",
  },
  mining: {
    id: "mining",
    path: "/mining",
    name: "Zec Mining",
    body: "Enter a hashrate to see your share of the network and what it would be expected to earn at the live reward and price, after pool fees and electricity.",
    status: "Calculator works now · live hashrate and price",
  },
  pay: {
    id: "pay",
    path: "/pay",
    name: "Zec Pay",
    body: "Build a payment request link and QR code for any Zcash address, with an amount and a memo. Wallets that support payment links fill in the payment for the sender.",
    status: "Link and QR code work now · ZIP 321 format",
  },
  mcp: {
    id: "mcp",
    path: "/mcp-console",
    name: "Zec MCP",
    body: "The same tools, shaped for AI agents. Pick a tool, see the exact request an agent would send, and run it.",
    status: "Console works now · agent endpoint live at zecclient.fun/mcp",
  },
} satisfies Record<string, ToolInfo>;

export const TOOLS: ToolInfo[] = Object.values(TOOL_BY_ID);
