import { describe, expect, it } from "vitest";
import { inspectAddress } from "@/lib/zcash-address";
import { checkHeaders, hashMeetsTarget, parseQuery, type BlockHeader } from "@/lib/zcash-chain";
import { MCP_TOOLS, buildRequest, callTool } from "@/lib/mcp-tools";

describe("Shield: address check", () => {
  it("recognises a mainnet transparent address seen on-chain", async () => {
    const report = await inspectAddress("t1e3MzghnjV3kvFpFuzvqLDpqmoXgc3drnR");
    expect(report).toMatchObject({ valid: true, kind: "p2pkh", privacy: "transparent", network: "mainnet" });
  });

  it("recognises script, testnet, Sapling, unified and TEX addresses", async () => {
    expect(await inspectAddress("t3MmdYLECqUKHbDFKsi5cFwWsAAgPX9MBZH")).toMatchObject({ kind: "p2sh" });
    expect(await inspectAddress("tmCvMwdEAgEWQeHkLRLikgypgcdUVY77byE")).toMatchObject({ network: "testnet" });
    expect(
      await inspectAddress("zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz23"),
    ).toMatchObject({ kind: "sapling", privacy: "shielded" });
    expect(
      await inspectAddress(
        "u1hn3c80ca9mm2tyw2ty520qva40hauvz9hn3c80ca9mm2tyw2ty520qva40hauvz9hn3c80ca9mm2tyw2ty520qva40hauvz9hn3c80ca9mm2tyw2ty520qva40hauvz9hn3cvghfa4",
      ),
    ).toMatchObject({ kind: "unified" });
    expect(await inspectAddress("tex1qswv8d59c2cpkryrey83a2hy3428n3kzf6fhmk")).toMatchObject({ kind: "tex" });
  });

  it("rejects a mistyped address and non-Zcash text", async () => {
    expect(await inspectAddress("t1e3MzghnjV3kvFpFuzvqLDpqmoXgc3drnS")).toMatchObject({ valid: false });
    expect(
      await inspectAddress("zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz24"),
    ).toMatchObject({ valid: false });
    expect(await inspectAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4")).toMatchObject({ valid: false });
    expect(await inspectAddress("hello")).toMatchObject({ valid: false });
  });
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

describe("Client: header checks", () => {
  it("accepts a real mainnet hash under its target and rejects one above it", () => {
    expect(hashMeetsTarget("0000000000f232e024feb8229c65b30c485ba99a9f6cdcbc6628a6bb7ee587da", 469831338)).toBe(true);
    expect(hashMeetsTarget("00000001f232e024feb8229c65b30c485ba99a9f6cdcbc6628a6bb7ee587da00", 469831338)).toBe(false);
  });

  it("checks heights are consecutive and reports the average spacing", () => {
    const ok = checkHeaders([header(12, "2026-12-24 15:02:30"), header(11, "2026-12-24 15:01:15"), header(10, "2026-12-24 15:00:00")]);
    expect(ok).toEqual({ consecutive: true, allUnderTarget: true, averageSpacing: 75 });
    expect(checkHeaders([header(12, "2026-12-24 15:02:30"), header(10, "2026-12-24 15:00:00")]).consecutive).toBe(false);
  });
});

describe("Scan: query parsing", () => {
  it("reads heights and 64-character IDs, and rejects anything else", () => {
    expect(parseQuery(" 3,710,000 ")).toEqual({ type: "height", height: 3710000 });
    expect(parseQuery("BF14627CBBC251D1E1632A2F17A8BA336DC646EF9668EBD90928BFF47AC0450C").type).toBe("hash");
    expect(parseQuery("abc").type).toBe("invalid");
  });
});

describe("MCP: tool calls", () => {
  it("builds a tools/call request and returns the tool result as text", async () => {
    const tool = MCP_TOOLS.find((t) => t.name === "zcash_check_address");
    if (!tool) throw new Error("tool missing");
    expect(buildRequest(tool, "abc").params).toEqual({ name: "zcash_check_address", arguments: { address: "abc" } });
    const response = await callTool(tool, "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc");
    expect(response.result.isError).toBe(false);
    expect(JSON.parse(response.result.content[0]?.text ?? "{}")).toMatchObject({ valid: true, kind: "p2pkh" });
  });
});
