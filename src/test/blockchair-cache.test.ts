import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CACHE_AGE, blockchairCached, clearBlockchairCache } from "@/lib/blockchair";

const answer = (height: number) => new Response(JSON.stringify({ data: { best_block_height: height } }));

describe("live data cache", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T08:00:00Z"));
    vi.stubGlobal("fetch", fetchMock);
    clearBlockchairCache();
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("reuses a recent answer instead of asking the data source again", async () => {
    fetchMock.mockResolvedValueOnce(answer(100));
    const first = await blockchairCached("stats");
    vi.advanceTimersByTime(CACHE_AGE.live - 1000);
    const second = await blockchairCached("stats");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second).toEqual({ data: { best_block_height: 100 }, fetchedAt: first.fetchedAt, stale: false });
  });

  it("asks again once the saved answer is too old and reports the new refresh time", async () => {
    fetchMock.mockResolvedValueOnce(answer(100)).mockResolvedValueOnce(answer(101));
    const first = await blockchairCached("stats");
    vi.advanceTimersByTime(CACHE_AGE.live + 1000);
    const second = await blockchairCached("stats");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(second.data).toEqual({ best_block_height: 101 });
    expect(second.fetchedAt - first.fetchedAt).toBe(CACHE_AGE.live + 1000);
  });

  it("shares one request between callers that ask at the same moment", async () => {
    fetchMock.mockResolvedValueOnce(answer(100));
    await Promise.all([blockchairCached("stats"), blockchairCached("stats")]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows the last saved answer, marked stale, when the data source limits requests", async () => {
    fetchMock.mockResolvedValueOnce(answer(100)).mockResolvedValueOnce(new Response("", { status: 429 }));
    const first = await blockchairCached("stats");
    vi.advanceTimersByTime(CACHE_AGE.live + 1000);
    const second = await blockchairCached("stats");
    expect(second).toEqual({ data: { best_block_height: 100 }, fetchedAt: first.fetchedAt, stale: true });
  });

  it("still reports the limit when nothing has been saved yet", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 429 }));
    await expect(blockchairCached("stats")).rejects.toThrow(/limiting requests/);
  });
});

describe("Live data cache: nothing found", () => {
  it("asks again after 15 seconds when a lookup found nothing, instead of keeping the miss for 5 minutes", async () => {
    vi.useFakeTimers();
    try {
      const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
      vi.stubGlobal("fetch", fetchSpy);
      await blockchairCached("dashboards/block/99999999", CACHE_AGE.lookup);
      vi.advanceTimersByTime(10_000);
      await blockchairCached("dashboards/block/99999999", CACHE_AGE.lookup);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(6_000);
      await blockchairCached("dashboards/block/99999999", CACHE_AGE.lookup);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
