import { describe, expect, it } from "vitest";
import { issuedThrough, supplyStatus } from "@/lib/zcash-supply";
import { estimateMining, parseHashrate } from "@/lib/zcash-mining";
import { buildPaymentUri, memoToBase64Url } from "@/lib/zcash-payment";
import { convert } from "@/lib/zcash-units";
import { MCP_TOOLS, buildRequest, callTool, parsePaymentText } from "@/lib/mcp-tools";

const ZEC = 100_000_000;
const SHIELDED = "zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz23";
const TRANSPARENT = "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc";

describe("Supply: ZEC issued by the reward schedule", () => {
  it("has issued half the cap at the first halving and three quarters at the second", () => {
    expect(issuedThrough(1_046_399)).toBe(10_500_000 * ZEC);
    expect(issuedThrough(2_726_399)).toBe(15_750_000 * ZEC);
    expect(issuedThrough(2_726_400)).toBe(15_750_000 * ZEC + 156_250_000);
  });

  it("reports what is left of 21 million and the daily issuance at 1,152 blocks a day", () => {
    const status = supplyStatus(2_726_400);
    expect(status.remainingZatoshi).toBe(21_000_000 * ZEC - status.issuedZatoshi);
    expect(status.issuedPerDayZatoshi).toBe(1_152 * 156_250_000);
    expect(status.issuedShare).toBeCloseTo(0.75, 4);
    expect(() => supplyStatus(100)).toThrow();
  });
});

describe("Mining: expected earnings", () => {
  it("pays a miner with 1% of the network 1% of the blocks and 80% of their reward", () => {
    const estimate = estimateMining({ hashrate: 1_000, networkHashrate: 100_000, height: 3_000_000, priceUsd: 100 });
    expect(estimate.networkShare).toBeCloseTo(0.01);
    expect(estimate.blocksPerDay).toBeCloseTo(11.52);
    expect(estimate.zatoshiPerDay).toBe(Math.round(11.52 * 156_250_000 * 0.8));
    expect(estimate.usdPerDay).toBeCloseTo(1_440, 0);
  });

  it("reads hashrates with units and rejects zero or missing figures", () => {
    expect(parseHashrate("120k")).toBe(120_000);
    expect(parseHashrate("1.5 MSol/s")).toBe(1_500_000);
    expect(() => parseHashrate("fast")).toThrow();
    expect(() => estimateMining({ hashrate: 0, networkHashrate: 1, height: 3_000_000, priceUsd: 1 })).toThrow();
    expect(() => estimateMining({ hashrate: 1, networkHashrate: 0, height: 3_000_000, priceUsd: 1 })).toThrow();
  });
});

describe("Pay: ZIP 321 payment request links", () => {
  it("encodes a memo as unpadded URL-safe base64, as in the ZIP 321 example", () => {
    expect(memoToBase64Url("This is a simple memo.")).toBe("VGhpcyBpcyBhIHNpbXBsZSBtZW1vLg");
  });

  it("builds a link with amount, memo and message", async () => {
    const request = await buildPaymentUri({
      address: SHIELDED,
      amount: "1.50",
      memo: "This is a simple memo.",
      message: "Thank you for your purchase",
    });
    expect(request).toMatchObject({
      valid: true,
      uri: `zcash:${SHIELDED}?amount=1.5&memo=VGhpcyBpcyBhIHNpbXBsZSBtZW1vLg&message=Thank%20you%20for%20your%20purchase`,
    });
    expect(await buildPaymentUri({ address: TRANSPARENT })).toMatchObject({ valid: true, uri: `zcash:${TRANSPARENT}` });
  });

  it("refuses a bad address, a memo to a transparent address, an oversized memo and a bad amount", async () => {
    expect((await buildPaymentUri({ address: "nope" })).valid).toBe(false);
    expect((await buildPaymentUri({ address: TRANSPARENT, memo: "hi" })).valid).toBe(false);
    expect((await buildPaymentUri({ address: SHIELDED, memo: "x".repeat(513) })).valid).toBe(false);
    expect((await buildPaymentUri({ address: SHIELDED, memo: "x".repeat(512) })).valid).toBe(true);
    expect((await buildPaymentUri({ address: SHIELDED, amount: "22000000" })).valid).toBe(false);
    expect((await buildPaymentUri({ address: SHIELDED, amount: "1.123456789" })).valid).toBe(false);
  });

  it("is offered to agents with structured arguments", async () => {
    const tool = MCP_TOOLS.find((t) => t.name === "zcash_payment_uri");
    if (!tool) throw new Error("tool missing");
    expect(parsePaymentText(`${SHIELDED}, 2, rent, May`)).toEqual({ address: SHIELDED, amount: "2", memo: "rent, May" });
    expect(buildRequest(tool, `${TRANSPARENT}, 0.5`).params.arguments).toEqual({ address: TRANSPARENT, amount: "0.5" });
    expect((await callTool(tool, `${TRANSPARENT}, 0.5`)).result.content[0]?.text).toContain(`zcash:${TRANSPARENT}?amount=0.5`);
    expect((await callTool(tool, "nope")).result.isError).toBe(true);
  });
});

describe("Convert: amounts typed without a leading or trailing digit", () => {
  it("reads .5 and 5. as numbers", () => {
    expect(convert(".5", "zec", 0)).toMatchObject({ valid: true, zatoshi: 50_000_000 });
    expect(convert("5.", "zec", 0)).toMatchObject({ valid: true, zatoshi: 500_000_000 });
  });
});
