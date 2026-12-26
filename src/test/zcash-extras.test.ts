import { afterEach, describe, expect, it, vi } from "vitest";
import { clearBlockchairCache } from "@/lib/blockchair";
import { qrMatrix, qrPath } from "@/lib/qr";
import { inspectAddress } from "@/lib/zcash-address";
import { fetchRecentHeaders, headerGaps, lookup, type BlockHeader } from "@/lib/zcash-chain";
import { halvingSchedule } from "@/lib/zcash-halving";
import { estimateMining, miningProfit } from "@/lib/zcash-mining";
import { buildPaymentUri } from "@/lib/zcash-payment";
import { supplyStatus } from "@/lib/zcash-supply";
import { normalizeAmount, zatoshiToUnit } from "@/lib/zcash-units";

const ZEC = 100_000_000;
const SHIELDED = "zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz23";
const TRANSPARENT = "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc";

const answer = (data: unknown) => vi.fn(async () => new Response(JSON.stringify({ data }), { status: 200 }));

afterEach(() => {
  vi.unstubAllGlobals();
  clearBlockchairCache();
});

const header = (height: number, time: string): BlockHeader => ({
  height,
  hash: "0000000000f232e024feb8229c65b30c485ba99a9f6cdcbc6628a6bb7ee587da",
  time,
  transactions: 1,
  size: 1629,
  bits: 469831338,
  difficulty: 1,
});

describe("Client: header timing", () => {
  it("gives each header the seconds since the block before it, and none for the oldest", () => {
    const gaps = headerGaps([
      header(12, "2026-12-24 15:03:00"),
      header(11, "2026-12-24 15:01:15"),
      header(10, "2026-12-24 15:00:00"),
    ]);
    expect(gaps).toEqual([105, 75, null]);
  });

  it("reports a problem instead of passing checks when the data source returns no headers", async () => {
    vi.stubGlobal("fetch", answer([]));
    await expect(fetchRecentHeaders(8)).rejects.toThrow("no blocks");
  });
});

describe("Shield: address details", () => {
  it("says which addresses can carry a memo and how they are encoded", async () => {
    expect(await inspectAddress(SHIELDED)).toMatchObject({ encoding: "Bech32", memo: true, length: 78 });
    expect(await inspectAddress(TRANSPARENT)).toMatchObject({ encoding: "Base58Check", memo: false, length: 35 });
  });
});

describe("Scan: block and transaction details", () => {
  it("reads a block's payout, fees and transaction list", async () => {
    vi.stubGlobal(
      "fetch",
      answer({
        "3000000": {
          block: {
            id: 3000000,
            hash: "0000000000573729e4db33678233e5dc0cc721c9c09977c64dcaa3f6344de8e9",
            time: "2025-07-20 03:51:13",
            bits: 469893441,
            difficulty: 66944785.8,
            transaction_count: 2,
            generation: 137500000,
            fee_total: 30000,
            output_total: 239051526,
            merkle_root: "68eb",
          },
          transactions: ["aa", "bb"],
        },
      }),
    );
    expect(await lookup("3,000,000")).toMatchObject({
      kind: "block",
      height: 3000000,
      generation: 137500000,
      feeTotal: 30000,
      underTarget: true,
      transactionIds: ["aa", "bb"],
    });
  });

  it("reads a transaction's public outputs and marks a block reward transaction", async () => {
    const hash = "43e966e190f8a63dda0add470e9439b2163f3c89a857488b966d6af2ee716851";
    vi.stubGlobal(
      "fetch",
      answer({
        [hash]: {
          transaction: { hash, block_id: 3000000, is_coinbase: true, output_count: 1, output_total: 5, expiry_height: 0 },
          outputs: [{ recipient: TRANSPARENT, value: 5 }],
        },
      }),
    );
    expect(await lookup(hash)).toMatchObject({
      kind: "transaction",
      isCoinbase: true,
      expiryHeight: 0,
      outputs: [{ recipient: TRANSPARENT, zatoshi: 5 }],
    });
  });
});

describe("Convert: units", () => {
  it("writes amounts in mZEC and µZEC exactly", () => {
    expect(zatoshiToUnit(123_456_789, 5)).toBe("1234.56789");
    expect(zatoshiToUnit(123_456_789, 2)).toBe("1234567.89");
    expect(zatoshiToUnit(100_000, 5)).toBe("1");
  });

  it("tidies typed amounts", () => {
    expect(normalizeAmount(" 1,250.5 ")).toBe("1250.5");
    expect(normalizeAmount(".5")).toBe("0.5");
    expect(normalizeAmount("5.")).toBe("5");
  });
});

describe("Halving: schedule", () => {
  it("lists past halvings, the next one and the ones after, each halving the reward", () => {
    const now = Date.UTC(2026, 11, 26);
    const schedule = halvingSchedule(3_000_000, now);
    expect(schedule.map((event) => [event.number, event.height, event.subsidyZatoshi, event.state])).toEqual([
      [1, 1_046_400, 312_500_000, "past"],
      [2, 2_726_400, 156_250_000, "past"],
      [3, 4_406_400, 78_125_000, "next"],
      [4, 6_086_400, 39_062_500, "later"],
      [5, 7_766_400, 19_531_250, "later"],
    ]);
    expect(schedule[1]?.estimatedTime).toBeNull();
    expect(schedule[2]?.estimatedTime).toBe(new Date(now + 1_406_400 * 75_000).toISOString());
  });
});

describe("Supply: next halving", () => {
  it("will have issued 18,375,000 ZEC when the third halving arrives", () => {
    const status = supplyStatus(3_000_000);
    expect(status.nextHalvingHeight).toBe(4_406_400);
    expect(status.issuedAtNextHalvingZatoshi).toBe(18_375_000 * ZEC);
  });
});

describe("Mining: costs", () => {
  const estimate = estimateMining({ hashrate: 1_000, networkHashrate: 100_000, height: 3_000_000, priceUsd: 100 });

  it("takes the pool fee off the earnings and electricity off the dollars", () => {
    // 11.52 blocks a day at 1.25 ZEC to the miner is 14.4 ZEC; a 2% fee leaves 14.112 ZEC.
    const profit = miningProfit(estimate, 100, { poolFeePercent: 2, powerWatts: 1_000, usdPerKwh: 0.1 });
    expect(profit.netZatoshiPerDay).toBe(1_411_200_000);
    expect(profit.netUsdPerDay).toBeCloseTo(1_411.2);
    expect(profit.powerUsdPerDay).toBeCloseTo(2.4);
    expect(profit.profitUsdPerDay).toBeCloseTo(1_408.8);
    expect(profit.breakEvenPriceUsd).toBeCloseTo(2.4 / 14.112);
  });

  it("treats missing costs as zero and gives no dollar figures without a price", () => {
    const profit = miningProfit(estimate, 0, {});
    expect(profit.netZatoshiPerDay).toBe(estimate.zatoshiPerDay);
    expect(profit.powerUsdPerDay).toBe(0);
    expect(profit.profitUsdPerDay).toBeNull();
  });
});

describe("Pay: label, amount and QR code", () => {
  it("adds the receiver's name and reads an amount typed as 5.", async () => {
    const request = await buildPaymentUri({ address: SHIELDED, amount: "5.", label: "Corner Coffee" });
    expect(request).toMatchObject({ valid: true, amountZec: "5", uri: `zcash:${SHIELDED}?amount=5&label=Corner%20Coffee` });
  });

  it("draws the link as a square QR code with one path square per dark module", () => {
    const matrix = qrMatrix(`zcash:${SHIELDED}?amount=0.25`);
    expect(matrix.length).toBeGreaterThanOrEqual(21);
    expect(matrix.every((row) => row.length === matrix.length)).toBe(true);
    // The top-left finder pattern: a dark corner square with a light ring inside it.
    expect(matrix[0]?.[0]).toBe(true);
    expect(matrix[1]?.[1]).toBe(false);
    expect(matrix[3]?.[3]).toBe(true);
    expect(qrPath(matrix).split("M").length - 1).toBe(matrix.flat().filter(Boolean).length);
  });
});
