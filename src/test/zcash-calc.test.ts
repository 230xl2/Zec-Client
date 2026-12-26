import { describe, expect, it } from "vitest";
import { estimateFee, parseFeeShape } from "@/lib/zcash-fee";
import { convert, zatoshiToZec } from "@/lib/zcash-units";
import { halvingStatus, halvingsAt } from "@/lib/zcash-halving";
import { MCP_TOOLS, buildRequest, callTool } from "@/lib/mcp-tools";

const none = { transparentInputs: 0, transparentOutputs: 0, saplingSpends: 0, saplingOutputs: 0, orchardActions: 0 };

describe("Fee: ZIP 317 conventional fee", () => {
  it("charges 5,000 zatoshis per action, never fewer than two actions", () => {
    expect(estimateFee(none).feeZatoshi).toBe(10_000);
    expect(estimateFee({ ...none, transparentInputs: 1, transparentOutputs: 2 }).feeZatoshi).toBe(10_000);
    expect(estimateFee({ ...none, orchardActions: 3 }).feeZatoshi).toBe(15_000);
  });

  it("counts the larger side of each pool and adds the pools together", () => {
    const estimate = estimateFee({
      transparentInputs: 4,
      transparentOutputs: 1,
      saplingSpends: 1,
      saplingOutputs: 2,
      orchardActions: 2,
    });
    expect(estimate).toMatchObject({ transparentActions: 4, saplingActions: 2, orchardActions: 2, logicalActions: 8 });
    expect(estimate.feeZatoshi).toBe(40_000);
  });

  it("reads comma-separated counts and rejects anything else", () => {
    expect(parseFeeShape("1, 2")).toEqual({ ...none, transparentInputs: 1, transparentOutputs: 2 });
    expect(() => parseFeeShape("one,two")).toThrow();
    expect(() => parseFeeShape("1,2,3,4,5,6")).toThrow();
  });

  it("is offered to agents with structured arguments", async () => {
    const tool = MCP_TOOLS.find((t) => t.name === "zcash_estimate_fee");
    if (!tool) throw new Error("tool missing");
    expect(buildRequest(tool, "3,0,0,0,2").params.arguments).toMatchObject({ transparent_inputs: 3, orchard_actions: 2 });
    const response = await callTool(tool, "3,0,0,0,2");
    expect(JSON.parse(response.result.content[0]?.text ?? "{}")).toMatchObject({ feeZatoshi: 25_000, feeZec: "0.00025" });
    expect((await callTool(tool, "abc")).result.isError).toBe(true);
  });
});

describe("Convert: units", () => {
  it("converts ZEC, zatoshis and dollars exactly", () => {
    expect(convert("1.5", "zec", 400)).toEqual({ valid: true, zatoshi: 150_000_000, zec: "1.5", usd: 600 });
    expect(convert("10,000", "zatoshi", 0)).toEqual({ valid: true, zatoshi: 10_000, zec: "0.0001", usd: null });
    expect(convert("$200", "usd", 400)).toMatchObject({ valid: true, zatoshi: 50_000_000, zec: "0.5" });
    expect(zatoshiToZec(156_250_000)).toBe("1.5625");
  });

  it("rejects bad amounts, too many decimals, a missing price and more than 21 million ZEC", () => {
    expect(convert("abc", "zec", 400).valid).toBe(false);
    expect(convert("0.123456789", "zec", 400).valid).toBe(false);
    expect(convert("5", "usd", 0).valid).toBe(false);
    expect(convert("21000001", "zec", 400).valid).toBe(false);
  });
});

describe("Halving: reward schedule", () => {
  it("matches the mainnet halvings at blocks 1,046,400 and 2,726,400", () => {
    expect(halvingsAt(1_046_399)).toBe(0);
    expect(halvingsAt(1_046_400)).toBe(1);
    expect(halvingsAt(2_726_399)).toBe(1);
    expect(halvingsAt(2_726_400)).toBe(2);
    expect(() => halvingsAt(100)).toThrow();
  });

  it("reports the reward, the next halving and the time left at 75 seconds a block", () => {
    const status = halvingStatus(3_713_366, Date.UTC(2026, 11, 26));
    expect(status).toMatchObject({
      halvingsSoFar: 2,
      subsidyZatoshi: 156_250_000,
      nextSubsidyZatoshi: 78_125_000,
      nextHalvingHeight: 4_406_400,
      blocksRemaining: 693_034,
      secondsRemaining: 693_034 * 75,
    });
    expect(status.estimatedTime.slice(0, 4)).toBe("2028");
  });
});
