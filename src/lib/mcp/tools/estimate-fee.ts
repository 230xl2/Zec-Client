import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { estimateFee } from "@/lib/zcash-fee";
import { zatoshiToZec } from "@/lib/zcash-units";

const counted = (what: string) => z.number().int().min(0).max(100_000).default(0).describe(`Number of ${what}.`);

export default defineTool({
  name: "zcash_estimate_fee",
  title: "Estimate a Zcash transaction fee",
  description:
    "Estimates the conventional Zcash transaction fee under ZIP 317 (5,000 zatoshis per logical action, minimum two actions) from the number of transparent, Sapling and Orchard parts. Computed locally; assumes standard-size transparent inputs and outputs.",
  inputSchema: {
    transparent_inputs: counted("transparent inputs"),
    transparent_outputs: counted("transparent outputs"),
    sapling_spends: counted("Sapling spends"),
    sapling_outputs: counted("Sapling outputs"),
    orchard_actions: counted("Orchard actions"),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input) => {
    const estimate = estimateFee({
      transparentInputs: input.transparent_inputs,
      transparentOutputs: input.transparent_outputs,
      saplingSpends: input.sapling_spends,
      saplingOutputs: input.sapling_outputs,
      orchardActions: input.orchard_actions,
    });
    const result = { ...estimate, feeZec: zatoshiToZec(estimate.feeZatoshi) };
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      structuredContent: { estimate: result },
    };
  },
});
