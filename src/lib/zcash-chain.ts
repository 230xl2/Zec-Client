import { CACHE_AGE, blockchair, num, record, str } from "./blockchair";

export type BlockHeader = {
  height: number;
  hash: string;
  time: string;
  transactions: number;
  size: number;
  bits: number;
};

/** Expands the compact "bits" field of a header into the full 256-bit difficulty target. */
export function targetFromBits(bits: number): bigint {
  const exponent = bits >>> 24;
  const mantissa = BigInt(bits & 0x007fffff);
  return exponent <= 3
    ? mantissa >> BigInt(8 * (3 - exponent))
    : mantissa << BigInt(8 * (exponent - 3));
}

export function hashMeetsTarget(hash: string, bits: number): boolean {
  if (!/^[0-9a-f]{64}$/i.test(hash)) return false;
  return BigInt(`0x${hash}`) <= targetFromBits(bits);
}

export type HeaderCheck = {
  consecutive: boolean;
  allUnderTarget: boolean;
  /** Average seconds between the headers, or null with fewer than two. */
  averageSpacing: number | null;
};

const utc = (time: string): number => Date.parse(`${time.replace(" ", "T")}Z`);

/** Headers are expected newest first, as the data source returns them. */
export function checkHeaders(headers: BlockHeader[]): HeaderCheck {
  const consecutive = headers.every((h, i) => {
    const next = headers[i + 1];
    return !next || h.height === next.height + 1;
  });
  const first = headers[0];
  const last = headers[headers.length - 1];
  const span = first && last ? (utc(first.time) - utc(last.time)) / 1000 : Number.NaN;
  return {
    consecutive,
    allUnderTarget: headers.every((h) => hashMeetsTarget(h.hash, h.bits)),
    averageSpacing:
      headers.length > 1 && Number.isFinite(span) ? Math.round(span / (headers.length - 1)) : null,
  };
}

const toHeader = (b: Record<string, unknown>): BlockHeader => ({
  height: num(b["id"]),
  hash: str(b["hash"]),
  time: str(b["time"]),
  transactions: num(b["transaction_count"]),
  size: num(b["size"]),
  bits: num(b["bits"]),
});

export async function fetchRecentHeaders(limit = 8): Promise<BlockHeader[]> {
  const count = Math.min(Math.max(Math.trunc(limit) || 8, 1), 20);
  const data = await blockchair(`blocks?limit=${count}`);
  if (!Array.isArray(data)) throw new Error("The live data source returned no blocks.");
  return data.flatMap((row) => {
    const b = record(row);
    return b ? [toHeader(b)] : [];
  });
}

export type ParsedQuery =
  | { type: "height"; height: number }
  | { type: "hash"; hash: string }
  | { type: "invalid"; reason: string };

export function parseQuery(input: string): ParsedQuery {
  const text = input.trim().replace(/,/g, "");
  if (/^\d{1,9}$/.test(text)) return { type: "height", height: Number(text) };
  if (/^[0-9a-fA-F]{64}$/.test(text)) return { type: "hash", hash: text.toLowerCase() };
  return {
    type: "invalid",
    reason: "Enter a block height (a number) or a 64-character block or transaction ID.",
  };
}

export type LookupResult =
  | {
      kind: "block";
      height: number;
      hash: string;
      time: string;
      transactions: number;
      size: number;
      miner: string;
      /** Net zatoshi moved into (+) or out of (−) the shielded pools. */
      shieldedDelta: number;
      underTarget: boolean;
    }
  | {
      kind: "transaction";
      hash: string;
      height: number;
      time: string;
      transparentInputs: number;
      transparentOutputs: number;
      fee: number;
      shieldedDelta: number;
    }
  | { kind: "not-found"; query: string }
  | { kind: "invalid"; reason: string };

const firstEntry = (data: unknown): Record<string, unknown> | null => {
  const map = record(data);
  return map ? record(Object.values(map)[0]) : null;
};

async function lookupBlock(id: string): Promise<LookupResult | null> {
  const block = record(firstEntry(await blockchair(`dashboards/block/${id}`, CACHE_AGE.lookup))?.["block"]);
  if (!block) return null;
  const header = toHeader(block);
  return {
    kind: "block",
    height: header.height,
    hash: header.hash,
    time: header.time,
    transactions: header.transactions,
    size: header.size,
    miner: str(block["guessed_miner"]) || "Unknown",
    shieldedDelta: num(block["shielded_value_delta_total"]),
    underTarget: hashMeetsTarget(header.hash, header.bits),
  };
}

async function lookupTransaction(hash: string): Promise<LookupResult | null> {
  const tx = record(firstEntry(await blockchair(`dashboards/transaction/${hash}`, CACHE_AGE.lookup))?.["transaction"]);
  if (!tx) return null;
  return {
    kind: "transaction",
    hash: str(tx["hash"]),
    height: num(tx["block_id"]),
    time: str(tx["time"]),
    transparentInputs: num(tx["input_count"]),
    transparentOutputs: num(tx["output_count"]),
    fee: num(tx["fee"]),
    shieldedDelta: num(tx["shielded_value_delta"]),
  };
}

export async function lookup(input: string): Promise<LookupResult> {
  const query = parseQuery(input);
  if (query.type === "invalid") return { kind: "invalid", reason: query.reason };
  if (query.type === "height") {
    return (await lookupBlock(String(query.height))) ?? { kind: "not-found", query: String(query.height) };
  }
  return (
    (await lookupTransaction(query.hash)) ??
    (await lookupBlock(query.hash)) ?? { kind: "not-found", query: query.hash }
  );
}

/** Formats zatoshi as ZEC, e.g. 41666668 -> "0.41666668". */
export function formatZec(zatoshi: number): string {
  return (zatoshi / 1e8).toLocaleString("en-US", { maximumFractionDigits: 8 });
}
