import { TARGET_SPACING_SECONDS } from "./zcash-halving";

export type DurationParts = { days: number; hours: number; minutes: number; seconds: number };

/** Splits a number of seconds into whole days, hours, minutes and seconds. A time already past counts as zero. */
export function splitDuration(totalSeconds: number): DurationParts {
  const total = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}

/** Reads elapsed seconds as a clock, such as 1:05. */
export function clockTime(totalSeconds: number): string {
  const total = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** How far the wait for the next block has come against the block target, capped at 1, and whether it has run over. */
export function blockPulse(secondsSinceBlock: number, target = TARGET_SPACING_SECONDS): { progress: number; overdue: boolean } {
  const elapsed = Math.max(0, secondsSinceBlock);
  return { progress: Math.min(1, elapsed / target), overdue: elapsed > target };
}
