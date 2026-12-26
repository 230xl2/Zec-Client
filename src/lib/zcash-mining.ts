import { halvingsAt, subsidyAfter } from "./zcash-halving";
import { BLOCKS_PER_DAY } from "./zcash-supply";
import { ZATOSHI_PER_ZEC } from "./zcash-units";

/** The share of each block reward paid to the miner; the rest goes to development funding. */
export const MINER_SHARE = 0.8;

export type MiningEstimate = {
  /** Your part of the whole network's hashrate, from 0 to 1. */
  networkShare: number;
  blocksPerDay: number;
  /** Average days between blocks when mining alone. */
  daysPerBlock: number;
  zatoshiPerDay: number;
  usdPerDay: number | null;
};

const MULTIPLIER: Record<string, number> = { "": 1, k: 1e3, m: 1e6, g: 1e9 };

/** Reads "500", "120 kSol/s" or "1.5M" as solutions per second. */
export function parseHashrate(text: string): number {
  const match = /^(\d+(?:\.\d+)?)\s*([kmg]?)\s*(?:sol(?:s)?(?:\/s)?|h\/s)?$/i.exec(text.trim().replace(/,/g, ""));
  const value = match ? Number(match[1]) * (MULTIPLIER[(match[2] ?? "").toLowerCase()] ?? 1) : Number.NaN;
  if (!(value > 0)) throw new Error("Give a hashrate above zero in solutions per second, such as 500, 120k or 1.5M.");
  return value;
}

/** Expected earnings at the 75-second block target, before transaction fees, pool fees and power costs. */
export function estimateMining(input: {
  hashrate: number;
  networkHashrate: number;
  height: number;
  priceUsd: number;
}): MiningEstimate {
  if (!(input.hashrate > 0)) throw new RangeError("Give a hashrate above zero.");
  if (!(input.networkHashrate > 0)) throw new RangeError("The live network hashrate is not available right now.");
  const networkShare = Math.min(1, input.hashrate / input.networkHashrate);
  const blocksPerDay = networkShare * BLOCKS_PER_DAY;
  const zatoshiPerDay = Math.round(blocksPerDay * subsidyAfter(halvingsAt(input.height)) * MINER_SHARE);
  return {
    networkShare,
    blocksPerDay,
    daysPerBlock: 1 / blocksPerDay,
    zatoshiPerDay,
    usdPerDay: input.priceUsd > 0 ? (zatoshiPerDay / ZATOSHI_PER_ZEC) * input.priceUsd : null,
  };
}
