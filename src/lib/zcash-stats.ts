import { blockchairCached, num, record, str } from "./blockchair";

export type ZcashStats = {
  height: number;
  bestBlockTime: string;
  blocks24h: number;
  transactions24h: number;
  mempoolTransactions: number;
  nodes: number;
  hashrate: number;
  priceUsd: number;
  priceChange24h: number;
  marketCapUsd: number;
  difficulty: number;
  /** When these figures were fetched from the data source, in milliseconds since 1970. */
  fetchedAt: number;
  /** True when the latest refresh failed and these are the last saved figures. */
  stale: boolean;
};

export async function fetchZcashStats(): Promise<ZcashStats> {
  const answer = await blockchairCached("stats");
  const d = record(answer.data);
  if (!d) throw new Error("Zcash stats response had no data");
  return {
    height: num(d["best_block_height"]),
    bestBlockTime: str(d["best_block_time"]),
    blocks24h: num(d["blocks_24h"]),
    transactions24h: num(d["transactions_24h"]),
    mempoolTransactions: num(d["mempool_transactions"]),
    nodes: num(d["nodes"]),
    hashrate: num(d["hashrate_24h"]),
    priceUsd: num(d["market_price_usd"]),
    priceChange24h: num(d["market_price_usd_change_24h_percentage"]),
    marketCapUsd: num(d["market_cap_usd"]),
    difficulty: num(d["difficulty"]),
    fetchedAt: answer.fetchedAt,
    stale: answer.stale,
  };
}

export function formatHashrate(solsPerSecond: number): string {
  const units = ["Sol/s", "kSol/s", "MSol/s", "GSol/s", "TSol/s"];
  let value = solsPerSecond;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unit] ?? "Sol/s"}`;
}

/** Blockchair returns UTC times as "YYYY-MM-DD HH:mm:ss". */
export function secondsSince(utcTime: string, now: number): number | null {
  const t = Date.parse(`${utcTime.replace(" ", "T")}Z`);
  return Number.isNaN(t) ? null : Math.max(0, Math.round((now - t) / 1000));
}
