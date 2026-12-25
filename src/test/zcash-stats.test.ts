import { describe, expect, it } from "vitest";
import { formatHashrate, secondsSince } from "@/lib/zcash-stats";

describe("zcash stats formatting", () => {
  it("scales hashrate to the nearest unit", () => {
    expect(formatHashrate(40506644036)).toBe("40.5 GSol/s");
    expect(formatHashrate(950)).toBe("950 Sol/s");
  });

  it("reads Blockchair times as UTC", () => {
    const now = Date.UTC(2026, 11, 24, 15, 8, 44);
    expect(secondsSince("2026-12-24 15:07:44", now)).toBe(60);
    expect(secondsSince("nonsense", now)).toBeNull();
  });
});
