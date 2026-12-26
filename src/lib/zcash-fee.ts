/**
 * The conventional transaction fee from ZIP 317: a fixed price per "logical action",
 * with a minimum number of actions always paid for.
 */
export const MARGINAL_FEE = 5_000;
export const GRACE_ACTIONS = 2;
const MAX_COUNT = 100_000;

export type FeeShape = {
  transparentInputs: number;
  transparentOutputs: number;
  saplingSpends: number;
  saplingOutputs: number;
  orchardActions: number;
};

export const FEE_FIELDS: { key: keyof FeeShape; label: string }[] = [
  { key: "transparentInputs", label: "Transparent inputs" },
  { key: "transparentOutputs", label: "Transparent outputs" },
  { key: "saplingSpends", label: "Sapling spends" },
  { key: "saplingOutputs", label: "Sapling outputs" },
  { key: "orchardActions", label: "Orchard actions" },
];

export type FeeEstimate = {
  transparentActions: number;
  saplingActions: number;
  orchardActions: number;
  /** Actions the transaction contains. */
  logicalActions: number;
  /** Actions it pays for: never fewer than the grace minimum. */
  paidActions: number;
  feeZatoshi: number;
};

const count = (value: number): number =>
  Number.isFinite(value) ? Math.min(MAX_COUNT, Math.max(0, Math.floor(value))) : 0;

/**
 * Transparent inputs and outputs are assumed to be the standard sizes (150 and 34 bytes),
 * so each one counts as one action, as ZIP 317 defines them.
 */
export function estimateFee(shape: FeeShape): FeeEstimate {
  const transparentActions = Math.max(count(shape.transparentInputs), count(shape.transparentOutputs));
  const saplingActions = Math.max(count(shape.saplingSpends), count(shape.saplingOutputs));
  const orchardActions = count(shape.orchardActions);
  const logicalActions = transparentActions + saplingActions + orchardActions;
  const paidActions = Math.max(GRACE_ACTIONS, logicalActions);
  return {
    transparentActions,
    saplingActions,
    orchardActions,
    logicalActions,
    paidActions,
    feeZatoshi: MARGINAL_FEE * paidActions,
  };
}

/** Reads "1,2,0,0,0": the five counts in the order of FEE_FIELDS. Missing trailing counts are zero. */
export function parseFeeShape(text: string): FeeShape {
  const parts = text.split(",").map((part) => part.trim());
  if (parts.length > FEE_FIELDS.length || parts.some((part) => !/^\d{1,6}$/.test(part))) {
    throw new Error(
      "Give up to five whole numbers separated by commas: transparent inputs, transparent outputs, Sapling spends, Sapling outputs, Orchard actions.",
    );
  }
  const at = (index: number) => Number(parts[index] ?? "0");
  return {
    transparentInputs: at(0),
    transparentOutputs: at(1),
    saplingSpends: at(2),
    saplingOutputs: at(3),
    orchardActions: at(4),
  };
}
