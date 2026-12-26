import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { buildPaymentUri } from "@/lib/zcash-payment";

export default defineTool({
  name: "zcash_payment_uri",
  title: "Build a Zcash payment request link",
  description:
    "Builds a ZIP 321 payment request link (zcash:address?amount=…&memo=…) after checking the address, the amount and the memo size. Built locally; nothing is sent or broadcast.",
  inputSchema: {
    address: z.string().min(1).describe("The Zcash address that should receive the payment."),
    amount: z.string().optional().describe("Amount in ZEC as a decimal string, such as 0.5."),
    memo: z.string().optional().describe("A text memo of up to 512 bytes. Shielded and unified addresses only."),
    message: z.string().optional().describe("A note shown to the payer by their wallet."),
    label: z.string().optional().describe("A name for the receiver, such as a shop name, shown by the payer's wallet."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ address, amount, memo, message, label }) => {
    const request = await buildPaymentUri({
      address,
      ...(amount === undefined ? {} : { amount }),
      ...(memo === undefined ? {} : { memo }),
      ...(message === undefined ? {} : { message }),
      ...(label === undefined ? {} : { label }),
    });
    return {
      content: [{ type: "text" as const, text: request.valid ? request.uri : request.reason }],
      structuredContent: { request: { ...request } },
      isError: !request.valid,
    };
  },
});
