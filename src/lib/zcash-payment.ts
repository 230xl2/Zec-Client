import { inspectAddress } from "./zcash-address";
import { MAX_ZATOSHI, normalizeAmount, zatoshiToZec, zecToZatoshi } from "./zcash-units";

/** A payment request link in the ZIP 321 format: zcash:<address>?amount=…&memo=…&message=… */
export const MEMO_MAX_BYTES = 512;

export type PaymentInput = {
  address: string;
  amount?: string;
  memo?: string;
  /** A note shown to the payer about this payment. */
  message?: string;
  /** A name for the receiver, such as a shop name, shown by the payer's wallet. */
  label?: string;
};

export type PaymentRequest =
  | { valid: true; uri: string; address: string; amountZec: string | null; memoBytes: number }
  | { valid: false; reason: string };

/** Base64 with the URL-safe alphabet and no padding, as ZIP 321 asks for memos. */
export function memoToBase64Url(memo: string): string {
  const bytes = new TextEncoder().encode(memo);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function buildPaymentUri(input: PaymentInput): Promise<PaymentRequest> {
  const address = input.address.trim();
  if (!address) return { valid: false, reason: "Enter the address that should receive the payment." };
  const report = await inspectAddress(address);
  if (!report.valid) return { valid: false, reason: `Not a valid Zcash address. ${report.reason}` };
  if (report.kind === "sprout") {
    return { valid: false, reason: "Payment requests cannot use the old Sprout addresses. Use a Sapling, unified or transparent address." };
  }

  const params: string[] = [];
  let amountZec: string | null = null;
  const amountText = normalizeAmount(input.amount ?? "");
  if (amountText) {
    const zatoshi = zecToZatoshi(amountText);
    if (zatoshi === null) return { valid: false, reason: "The amount is a number of ZEC with up to 8 decimal places." };
    if (zatoshi > MAX_ZATOSHI) return { valid: false, reason: "That is more than the 21 million ZEC that can ever exist." };
    amountZec = zatoshiToZec(zatoshi);
    params.push(`amount=${amountZec}`);
  }

  const memo = input.memo ?? "";
  const memoBytes = new TextEncoder().encode(memo).length;
  if (memo) {
    if (report.privacy === "transparent") {
      return { valid: false, reason: "A memo can only be sent to a shielded or unified address. Remove the memo or use another address." };
    }
    if (memoBytes > MEMO_MAX_BYTES) {
      return { valid: false, reason: `The memo is ${memoBytes} bytes. A memo holds at most ${MEMO_MAX_BYTES}.` };
    }
    params.push(`memo=${memoToBase64Url(memo)}`);
  }

  const message = (input.message ?? "").trim();
  if (message) params.push(`message=${encodeURIComponent(message)}`);

  const label = (input.label ?? "").trim();
  if (label) params.push(`label=${encodeURIComponent(label)}`);

  return {
    valid: true,
    uri: `zcash:${address}${params.length ? `?${params.join("&")}` : ""}`,
    address,
    amountZec,
    memoBytes,
  };
}
