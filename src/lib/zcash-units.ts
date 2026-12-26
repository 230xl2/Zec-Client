/** Converts between ZEC, zatoshis (the smallest unit) and US dollars. */
export const ZATOSHI_PER_ZEC = 100_000_000;
export const MAX_ZATOSHI = 21_000_000 * ZATOSHI_PER_ZEC;

export type Unit = "zec" | "zatoshi" | "usd";

export type Conversion =
  | { valid: true; zatoshi: number; zec: string; usd: number | null }
  | { valid: false; reason: string };

/** Exact: reads the decimal digits as text instead of multiplying a float. */
export function zecToZatoshi(text: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,8}))?$/.exec(text);
  if (!match) return null;
  const whole = Number(match[1] ?? "0");
  const fraction = Number((match[2] ?? "").padEnd(8, "0"));
  return whole * ZATOSHI_PER_ZEC + fraction;
}

/** Writes zatoshis in a unit that is 10^decimals zatoshis: 8 for ZEC, 5 for mZEC, 2 for µZEC. */
export function zatoshiToUnit(zatoshi: number, decimals: number): string {
  const scale = 10 ** decimals;
  const whole = Math.floor(zatoshi / scale);
  const fraction = String(zatoshi % scale).padStart(decimals, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

export const zatoshiToZec = (zatoshi: number): string => zatoshiToUnit(zatoshi, 8);

/** Tidies a typed amount: drops spaces, commas and a dollar sign, and reads ".5" as 0.5 and "5." as 5. */
export function normalizeAmount(text: string): string {
  return text
    .replace(/[\s,$]/g, "")
    .replace(/^\./, "0.")
    .replace(/^(\d+)\.$/, "$1");
}

/** `priceUsd` is the live price of one ZEC, or 0 when it is not known. */
export function convert(amount: string, unit: Unit, priceUsd: number): Conversion {
  const text = normalizeAmount(amount);
  if (!text) return { valid: false, reason: "Enter an amount." };
  let zatoshi: number | null;
  if (unit === "zec") {
    zatoshi = zecToZatoshi(text);
    if (zatoshi === null) return { valid: false, reason: "ZEC amounts are numbers with up to 8 decimal places." };
  } else if (unit === "zatoshi") {
    if (!/^\d+$/.test(text)) return { valid: false, reason: "Zatoshis are whole numbers." };
    zatoshi = Number(text);
  } else {
    if (!/^\d+(\.\d+)?$/.test(text)) return { valid: false, reason: "Enter a dollar amount, such as 25.50." };
    if (!(priceUsd > 0)) return { valid: false, reason: "The live ZEC price is not available right now." };
    zatoshi = Math.round((Number(text) / priceUsd) * ZATOSHI_PER_ZEC);
  }
  if (zatoshi > MAX_ZATOSHI) return { valid: false, reason: "That is more than the 21 million ZEC that can ever exist." };
  return {
    valid: true,
    zatoshi,
    zec: zatoshiToZec(zatoshi),
    usd: priceUsd > 0 ? (zatoshi / ZATOSHI_PER_ZEC) * priceUsd : null,
  };
}
