import { BLOSSOM_HEIGHT, TARGET_SPACING_SECONDS, halvingHeight, halvingsAt, subsidyAfter } from "./zcash-halving";
import { MAX_ZATOSHI } from "./zcash-units";

/**
 * Zatoshis issued by blocks before the Blossom upgrade: 125,000 ZEC during the 20,000-block
 * slow start, then 12.5 ZEC for each of the 633,600 blocks up to height 653,599.
 */
const ISSUED_BEFORE_BLOSSOM = 804_500_000_000_000;

export const BLOCKS_PER_DAY = 86_400 / TARGET_SPACING_SECONDS;

/** Total block rewards created up to and including `height`, in zatoshis. */
export function issuedThrough(height: number): number {
  const halvings = halvingsAt(height);
  let total = ISSUED_BEFORE_BLOSSOM;
  for (let era = 0; era <= halvings; era += 1) {
    const start = Math.max(BLOSSOM_HEIGHT, halvingHeight(era));
    const end = Math.min(height, halvingHeight(era + 1) - 1);
    total += (end - start + 1) * subsidyAfter(era);
  }
  return total;
}

export type SupplyStatus = {
  height: number;
  issuedZatoshi: number;
  maxZatoshi: number;
  remainingZatoshi: number;
  /** Share of the 21 million ZEC cap already issued, from 0 to 1. */
  issuedShare: number;
  subsidyZatoshi: number;
  /** New ZEC per day at the 75-second block target. */
  issuedPerDayZatoshi: number;
  /** New ZEC per year as a share of what already exists, from 0 to 1. */
  yearlyInflation: number;
  nextHalvingHeight: number;
  /** Total issued once the last block before the next halving is mined. */
  issuedAtNextHalvingZatoshi: number;
};

export function supplyStatus(height: number): SupplyStatus {
  const issuedZatoshi = issuedThrough(height);
  const subsidyZatoshi = subsidyAfter(halvingsAt(height));
  const issuedPerDayZatoshi = subsidyZatoshi * BLOCKS_PER_DAY;
  const nextHalvingHeight = halvingHeight(halvingsAt(height) + 1);
  return {
    height,
    issuedZatoshi,
    maxZatoshi: MAX_ZATOSHI,
    remainingZatoshi: MAX_ZATOSHI - issuedZatoshi,
    issuedShare: issuedZatoshi / MAX_ZATOSHI,
    subsidyZatoshi,
    issuedPerDayZatoshi,
    yearlyInflation: (issuedPerDayZatoshi * 365) / issuedZatoshi,
    nextHalvingHeight,
    issuedAtNextHalvingZatoshi: issuedThrough(nextHalvingHeight - 1),
  };
}
