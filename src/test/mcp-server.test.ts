import { afterEach, describe, expect, it, vi } from "vitest";
import { ToolContext } from "@lovable.dev/mcp-js";
import checkAddress from "@/lib/mcp/tools/check-address";
import networkStats from "@/lib/mcp/tools/network-stats";
import { clearBlockchairCache } from "@/lib/blockchair";

const ctx = new ToolContext(undefined);

afterEach(() => {
  vi.unstubAllGlobals();
  clearBlockchairCache();
});

describe("MCP server tools", () => {
  it("check-address classifies an address locally, without any network call", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const result = await checkAddress.handler({ address: "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc" }, ctx);
    expect(result.structuredContent).toMatchObject({
      report: { valid: true, kind: "p2pkh", privacy: "transparent", network: "mainnet" },
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("network-stats returns public figures from the data source", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              data: { best_block_height: 3141592, hashrate_24h: "40506644036", market_price_usd: 512.5 },
            }),
            { status: 200 },
          ),
      ),
    );
    const result = await networkStats.handler({}, ctx);
    expect(result.structuredContent).toMatchObject({ stats: { height: 3141592, priceUsd: 512.5 } });
    expect(JSON.stringify(result.content)).toContain("3141592");
  });
});
