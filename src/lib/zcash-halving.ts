/**
 * Zcash mainnet block reward schedule since the Blossom upgrade (ZIP 208), which halved the
 * block time to 75 seconds and doubled the number of blocks between halvings.
 */
export const BLOSSOM_HEIGHT = 653_600;
const SLOW_START_SHIFT = 10_000;
const POST_BLOSSOM_HALVING_INTERVAL = 1_680_000;
const POST_BLOSSOM_SUBSIDY = 625_000_000;
export const TARGET_SPACING_SECONDS = 75;

/** Blossom-length blocks counted from the start of the schedule to the Blossom upgrade. */
const OFFSET = (BLOSSOM_HEIGHT - SLOW_START_SHIFT) * 2;

export type HalvingStatus = {
  height: number;
  halvingsSoFar: number;
  subsidyZatoshi: number;
  nextSubsidyZatoshi: number;
  nextHalvingHeight: number;
  blocksRemaining: number;
  /** At the 75-second target; real block times vary. */
  secondsRemaining: number;
  /** Estimated time of the next halving, as an ISO date. */
  estimatedTime: string;
  /** How far through the current reward era the chain is, from 0 to 1. */
  progress: number;
};

export function halvingsAt(height: number): number {
  if (!Number.isInteger(height) || height < BLOSSOM_HEIGHT) {
    throw new RangeError(`Give a block height of ${BLOSSOM_HEIGHT} (the Blossom upgrade) or later.`);
  }
  return Math.floor((OFFSET + height - BLOSSOM_HEIGHT) / POST_BLOSSOM_HALVING_INTERVAL);
}

export const subsidyAfter = (halvings: number): number => Math.floor(POST_BLOSSOM_SUBSIDY / 2 ** halvings);

export const halvingHeight = (halving: number): number =>
  BLOSSOM_HEIGHT + halving * POST_BLOSSOM_HALVING_INTERVAL - OFFSET;

/** `now` is the time the height was read, in milliseconds since 1970. */
export function halvingStatus(height: number, now: number): HalvingStatus {
  const halvingsSoFar = halvingsAt(height);
  const nextHalvingHeight = halvingHeight(halvingsSoFar + 1);
  const blocksRemaining = nextHalvingHeight - height;
  const secondsRemaining = blocksRemaining * TARGET_SPACING_SECONDS;
  return {
    height,
    halvingsSoFar,
    subsidyZatoshi: subsidyAfter(halvingsSoFar),
    nextSubsidyZatoshi: subsidyAfter(halvingsSoFar + 1),
    nextHalvingHeight,
    blocksRemaining,
    secondsRemaining,
    estimatedTime: new Date(now + secondsRemaining * 1000).toISOString(),
    progress: 1 - blocksRemaining / POST_BLOSSOM_HALVING_INTERVAL,
  };
}
