import { fetchZcashStats } from "./zcash-stats";
import { inspectAddress } from "./zcash-address";
import { checkHeaders, fetchRecentHeaders, lookup } from "./zcash-chain";
import { estimateFee, parseFeeShape } from "./zcash-fee";
import { halvingStatus } from "./zcash-halving";
import { zatoshiToZec } from "./zcash-units";
import { supplyStatus } from "./zcash-supply";
import { estimateMining, parseHashrate } from "./zcash-mining";
import { buildPaymentUri, type PaymentInput } from "./zcash-payment";

/** Reads "address, amount, memo": the amount and memo are optional, and the memo may contain commas. */
export function parsePaymentText(text: string): PaymentInput {
  const [address = "", amount = "", ...memo] = text.split(",");
  const memoText = memo.join(",").trim();
  return {
    address: address.trim(),
    ...(amount.trim() ? { amount: amount.trim() } : {}),
    ...(memoText ? { memo: memoText } : {}),
  };
}

/** The tools Zec MCP offers, described the way the Model Context Protocol lists them. */
export type McpTool = {
  name: string;
  description: string;
  /** The single text argument a tool takes, when it takes one. */
  argument?: { name: string; description: string; example: string };
  /** Turns the text argument into the arguments an agent would send, when they are not one text field. */
  toArguments?: (argument: string) => Record<string, unknown>;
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
  {
    name: "zcash_estimate_fee",
    description: "Estimates the conventional fee (ZIP 317) for a transaction of a given shape.",
    argument: {
      name: "counts",
      description: "Transparent inputs, transparent outputs, Sapling spends, Sapling outputs, Orchard actions",
      example: "1,2,0,0,0",
    },
    toArguments: (counts) => {
      try {
        const shape = parseFeeShape(counts);
        return {
          transparent_inputs: shape.transparentInputs,
          transparent_outputs: shape.transparentOutputs,
          sapling_spends: shape.saplingSpends,
          sapling_outputs: shape.saplingOutputs,
          orchard_actions: shape.orchardActions,
        };
      } catch {
        return { counts };
      }
    },
    run: async (counts) => {
      const estimate = estimateFee(parseFeeShape(counts));
      return { ...estimate, feeZec: zatoshiToZec(estimate.feeZatoshi) };
    },
  },
  {
    name: "zcash_next_halving",
    description: "The current block reward and when the next halving is expected.",
    run: async () => {
      const stats = await fetchZcashStats();
      return halvingStatus(stats.height, stats.fetchedAt);
    },
  },
  {
    name: "zcash_supply",
    description: "How much ZEC has been issued so far and how much of the 21 million cap is left.",
    run: async () => supplyStatus((await fetchZcashStats()).height),
  },
  {
    name: "zcash_mining_estimate",
    description: "Expected ZEC and dollars per day for a hashrate, against the live network.",
    argument: { name: "hashrate_sols", description: "Your hashrate in Sol/s, such as 500, 120k or 1.5M", example: "120k" },
    toArguments: (text) => {
      try {
        return { hashrate_sols: parseHashrate(text) };
      } catch {
        return { hashrate_sols: text };
      }
    },
    run: async (text) => {
      const stats = await fetchZcashStats();
      return estimateMining({
        hashrate: parseHashrate(text),
        networkHashrate: stats.hashrate,
        height: stats.height,
        priceUsd: stats.priceUsd,
      });
    },
  },
  {
    name: "zcash_payment_uri",
    description: "Builds a ZIP 321 payment request link from an address, an amount and a memo.",
    argument: {
      name: "request",
      description: "Address, then optionally an amount in ZEC and a memo, separated by commas",
      example: "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc, 0.5",
    },
    toArguments: (text) => ({ ...parsePaymentText(text) }),
    run: async (text) => {
      const request = await buildPaymentUri(parsePaymentText(text));
      if (!request.valid) throw new Error(request.reason);
      return request;
    },
  },
];

export function buildRequest(tool: McpTool, argument: string) {
  return {
    jsonrpc: "2.0" as const,
    id: 1,
    method: "tools/call" as const,
    params: {
      name: tool.name,
      arguments: tool.argument ? (tool.toArguments?.(argument) ?? { [tool.argument.name]: argument }) : {},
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
