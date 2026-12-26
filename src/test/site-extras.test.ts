import { describe, expect, it } from "vitest";
import { blockPulse, clockTime, splitDuration } from "@/lib/countdown";
import { GLOSSARY, filterGlossary } from "@/lib/glossary";
import { SITE_PAGES, scanTarget, searchPages } from "@/lib/site-search";
import { randomHeight } from "@/lib/zcash-chain";

describe("Countdown", () => {
  it("splits seconds into days, hours, minutes and seconds", () => {
    expect(splitDuration(2 * 86_400 + 3 * 3_600 + 4 * 60 + 5)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
  });

  it("shows zero once the moment has passed", () => {
    expect(splitDuration(-30)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it("measures the wait for the next block against the 75-second target", () => {
    expect(blockPulse(30)).toEqual({ progress: 0.4, overdue: false });
    expect(blockPulse(75)).toEqual({ progress: 1, overdue: false });
    expect(blockPulse(200)).toEqual({ progress: 1, overdue: true });
    expect(clockTime(65)).toBe("1:05");
  });
});

describe("Quick search", () => {
  it("lists every page when nothing is typed", () => {
    expect(searchPages("")).toHaveLength(SITE_PAGES.length);
  });

  it("finds a tool by what it does, not only by its name", () => {
    expect(searchPages("qr").map((page) => page.path)).toEqual(["/pay"]);
    expect(searchPages("zec fee").map((page) => page.path)).toEqual(["/fee"]);
    expect(searchPages("nonsense words")).toEqual([]);
  });

  it("offers a Scan lookup for a block height or a 64-character ID only", () => {
    expect(scanTarget("3,000,000")).toBe(3_000_000);
    expect(scanTarget("A".repeat(64))).toBe("a".repeat(64));
    expect(scanTarget("zec fee")).toBeNull();
  });
});

describe("Glossary", () => {
  it("is in alphabetical order with no repeated term", () => {
    const names = GLOSSARY.map((entry) => entry.term.toLowerCase());
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(new Set(names).size).toBe(names.length);
  });

  it("filters by words in the term or its meaning", () => {
    expect(filterGlossary("zatoshi 317").map((entry) => entry.term)).toEqual(["ZIP 317"]);
    expect(filterGlossary("").length).toBe(GLOSSARY.length);
    expect(filterGlossary("no such thing")).toEqual([]);
  });
});

describe("Scan: random block", () => {
  it("stays between the first block and the newest one", () => {
    expect(randomHeight(100, () => 0)).toBe(1);
    expect(randomHeight(100, () => 0.999999)).toBe(100);
    expect(randomHeight(0, () => 0.5)).toBe(1);
  });
});
