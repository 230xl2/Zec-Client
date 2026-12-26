import { CACHE_AGE, blockchair, num, record, str } from "./blockchair";

export type BlockHeader = {
  height: number;
  hash: string;
  time: string;
  transactions: number;
  size: number;
  bits: number;
  difficulty: number;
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
  difficulty: num(b["difficulty"]),
});

export async function fetchRecentHeaders(limit = 8): Promise<BlockHeader[]> {
  const count = Math.min(Math.max(Math.trunc(limit) || 8, 1), 20);
  const data = await blockchair(`blocks?limit=${count}`);
  if (!Array.isArray(data)) throw new Error("The live data source returned no blocks.");
  const headers = data.flatMap((row) => {
    const b = record(row);
    return b ? [toHeader(b)] : [];
  });
  if (headers.length === 0) throw new Error("The live data source returned no blocks.");
  return headers;
}

/**
 * Seconds between each header and the one before it (the next in the list, as headers are
 * newest first). The oldest header has no earlier one to compare with, so its gap is null.
 */
export function headerGaps(headers: BlockHeader[]): (number | null)[] {
  return headers.map((h, i) => {
    const earlier = headers[i + 1];
    const gap = earlier ? (utc(h.time) - utc(earlier.time)) / 1000 : Number.NaN;
    return Number.isFinite(gap) ? gap : null;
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

export type TransparentOutput = { recipient: string; zatoshi: number };

export type LookupResult =
  | {
      kind: "block";
      height: number;
      hash: string;
      time: string;
      transactions: number;
      size: number;
      miner: string;
      difficulty: number;
      merkleRoot: string;
      /** New zatoshi paid out by this block's first transaction. */
      generation: number;
      /** Fees collected from the block's transactions, in zatoshi. */
      feeTotal: number;
      /** Zatoshi sent to transparent outputs. */
      outputTotal: number;
      /** Net zatoshi moved into (+) or out of (−) the shielded pools. */
      shieldedDelta: number;
      underTarget: boolean;
      /** The first transaction IDs in the block, at most TRANSACTION_SAMPLE of them. */
      transactionIds: string[];
    }
  | {
      kind: "transaction";
      hash: string;
      height: number;
      time: string;
      size: number;
      version: number;
      isCoinbase: boolean;
      /** The last block this transaction could be mined in; 0 when it never expires. */
      expiryHeight: number;
      transparentInputs: number;
      transparentOutputs: number;
      inputTotal: number;
      outputTotal: number;
      saplingSpends: number;
      saplingOutputs: number;
      fee: number;
      shieldedDelta: number;
      /** The first transparent outputs, at most OUTPUT_SAMPLE of them. */
      outputs: TransparentOutput[];
    }
  | { kind: "not-found"; query: string }
  | { kind: "invalid"; reason: string };

export const TRANSACTION_SAMPLE = 10;
export const OUTPUT_SAMPLE = 8;

const firstEntry = (data: unknown): Record<string, unknown> | null => {
  const map = record(data);
  return map ? record(Object.values(map)[0]) : null;
};

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

async function lookupBlock(id: string): Promise<LookupResult | null> {
  const entry = firstEntry(await blockchair(`dashboards/block/${id}`, CACHE_AGE.lookup));
  const block = record(entry?.["block"]);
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
    difficulty: header.difficulty,
    merkleRoot: str(block["merkle_root"]),
    generation: num(block["generation"]),
    feeTotal: num(block["fee_total"]),
    outputTotal: num(block["output_total"]),
    shieldedDelta: num(block["shielded_value_delta_total"]),
    underTarget: hashMeetsTarget(header.hash, header.bits),
    transactionIds: list(entry?.["transactions"])
      .filter((id): id is string => typeof id === "string")
      .slice(0, TRANSACTION_SAMPLE),
  };
}

async function lookupTransaction(hash: string): Promise<LookupResult | null> {
  const entry = firstEntry(await blockchair(`dashboards/transaction/${hash}`, CACHE_AGE.lookup));
  const tx = record(entry?.["transaction"]);
  if (!tx) return null;
  return {
    kind: "transaction",
    hash: str(tx["hash"]),
    height: num(tx["block_id"]),
    time: str(tx["time"]),
    size: num(tx["size"]),
    version: num(tx["version"]),
    isCoinbase: tx["is_coinbase"] === true,
    expiryHeight: num(tx["expiry_height"]),
    transparentInputs: num(tx["input_count"]),
    transparentOutputs: num(tx["output_count"]),
    inputTotal: num(tx["input_total"]),
    outputTotal: num(tx["output_total"]),
    saplingSpends: list(tx["shielded_input_raw"]).length,
    saplingOutputs: list(tx["shielded_output_raw"]).length,
    fee: num(tx["fee"]),
    shieldedDelta: num(tx["shielded_value_delta"]),
    outputs: list(entry?.["outputs"])
      .slice(0, OUTPUT_SAMPLE)
      .flatMap((row) => {
        const output = record(row);
        return output ? [{ recipient: str(output["recipient"]), zatoshi: num(output["value"]) }] : [];
      }),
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

/** A block height picked at random between the first block and the newest one. */
export function randomHeight(tip: number, random: () => number = Math.random): number {
  return Math.min(Math.max(1, tip), 1 + Math.floor(random() * Math.max(1, tip)));
}
