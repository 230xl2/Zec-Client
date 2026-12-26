/** Decodes a Zcash address locally and reports which pool it belongs to. Nothing is sent anywhere. */
export type AddressReport =
  | {
      valid: true;
      kind: "p2pkh" | "p2sh" | "tex" | "sprout" | "sapling" | "unified";
      title: string;
      privacy: "transparent" | "shielded" | "unified";
      network: "mainnet" | "testnet";
      /** How the address text is encoded, which decides its checksum. */
      encoding: "Base58Check" | "Bech32" | "Bech32m";
      /** Whether a payment to this address can carry an encrypted memo. */
      memo: boolean;
      /** Characters in the address. */
      length: number;
      summary: string;
    }
  | { valid: false; reason: string };

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BECH32 = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const BECH32M_CONST = 0x2bc830a3;

function base58Decode(text: string): Uint8Array | null {
  let n = 0n;
  for (const ch of text) {
    const i = BASE58.indexOf(ch);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  const body: number[] = [];
  while (n > 0n) {
    body.unshift(Number(n & 0xffn));
    n >>= 8n;
  }
  let zeros = 0;
  while (text[zeros] === "1") zeros += 1;
  const out = new Uint8Array(zeros + body.length);
  out.set(body, zeros);
  return out;
}

async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function base58CheckDecode(text: string): Promise<Uint8Array | "bad-checksum" | null> {
  const raw = base58Decode(text);
  if (!raw || raw.length < 5) return null;
  const payload = raw.slice(0, -4);
  const digest = await sha256(await sha256(payload));
  for (let i = 0; i < 4; i += 1) {
    if (digest[i] !== raw[raw.length - 4 + i]) return "bad-checksum";
  }
  return payload;
}

function polymod(values: number[]): number {
  const gen = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    gen.forEach((g, i) => {
      if ((top >>> i) & 1) chk ^= g;
    });
  }
  return chk >>> 0;
}

function bech32Decode(
  text: string,
): { hrp: string; words: number; variant: "bech32" | "bech32m" } | "bad-checksum" | null {
  if (text !== text.toLowerCase() && text !== text.toUpperCase()) return null;
  const lower = text.toLowerCase();
  const split = lower.lastIndexOf("1");
  if (split < 1 || lower.length - split - 1 < 6) return null;
  const hrp = lower.slice(0, split);
  const data: number[] = [];
  for (const ch of lower.slice(split + 1)) {
    const i = BECH32.indexOf(ch);
    if (i < 0) return null;
    data.push(i);
  }
  const expanded = [
    ...[...hrp].map((c) => c.charCodeAt(0) >>> 5),
    0,
    ...[...hrp].map((c) => c.charCodeAt(0) & 31),
  ];
  const check = polymod([...expanded, ...data]);
  if (check !== 1 && check !== BECH32M_CONST) return "bad-checksum";
  return { hrp, words: data.length - 6, variant: check === 1 ? "bech32" : "bech32m" };
}

const BAD_CHECKSUM = "The checksum doesn't match. One or more characters are wrong or missing.";

const TRANSPARENT_PREFIXES: {
  bytes: [number, number];
  kind: "p2pkh" | "p2sh";
  network: "mainnet" | "testnet";
}[] = [
  { bytes: [0x1c, 0xb8], kind: "p2pkh", network: "mainnet" },
  { bytes: [0x1c, 0xbd], kind: "p2sh", network: "mainnet" },
  { bytes: [0x1d, 0x25], kind: "p2pkh", network: "testnet" },
  { bytes: [0x1c, 0xba], kind: "p2sh", network: "testnet" },
];

export async function inspectAddress(input: string): Promise<AddressReport> {
  const text = input.trim();
  if (text === "") return { valid: false, reason: "Enter a Zcash address to check." };
  if (/\s/.test(text)) return { valid: false, reason: "An address can't contain spaces." };

  const bech = bech32Decode(text);
  if (bech === "bad-checksum") return { valid: false, reason: BAD_CHECKSUM };
  if (bech) {
    const bytes = Math.floor((bech.words * 5) / 8);
    const network = bech.hrp.includes("test") ? "testnet" : "mainnet";
    if ((bech.hrp === "zs" || bech.hrp === "ztestsapling") && bech.variant === "bech32" && bytes === 43) {
      return {
        valid: true,
        kind: "sapling",
        title: "Sapling shielded address",
        privacy: "shielded",
        network,
        encoding: "Bech32",
        memo: true,
        length: text.length,
        summary: "Payments to this address hide the sender, the receiver and the amount on-chain.",
      };
    }
    if ((bech.hrp === "u" || bech.hrp === "utest") && bech.variant === "bech32m" && bytes >= 40) {
      return {
        valid: true,
        kind: "unified",
        title: "Unified address",
        privacy: "unified",
        network,
        encoding: "Bech32m",
        memo: true,
        length: text.length,
        summary:
          "One address that can bundle Orchard, Sapling and transparent receivers. A wallet pays the most private receiver it supports.",
      };
    }
    if ((bech.hrp === "tex" || bech.hrp === "textest") && bech.variant === "bech32m" && bytes === 20) {
      return {
        valid: true,
        kind: "tex",
        title: "Transparent-source-only address (TEX)",
        privacy: "transparent",
        network,
        encoding: "Bech32m",
        memo: false,
        length: text.length,
        summary: "Used by exchanges. It only accepts funds from transparent addresses, and payments are public on-chain.",
      };
    }
    return { valid: false, reason: "The checksum is fine, but this isn't a Zcash address type." };
  }

  const payload = await base58CheckDecode(text);
  if (payload === "bad-checksum") return { valid: false, reason: BAD_CHECKSUM };
  if (payload) {
    const match = TRANSPARENT_PREFIXES.find(
      (p) => payload[0] === p.bytes[0] && payload[1] === p.bytes[1] && payload.length === 22,
    );
    if (match) {
      return {
        valid: true,
        kind: match.kind,
        title: match.kind === "p2pkh" ? "Transparent address (pay to public key)" : "Transparent address (pay to script)",
        privacy: "transparent",
        network: match.network,
        encoding: "Base58Check",
        memo: false,
        length: text.length,
        summary: "Balances and payments for this address are public on-chain, like Bitcoin.",
      };
    }
    if (payload[0] === 0x16 && payload[1] === 0x9a && payload.length === 66) {
      return {
        valid: true,
        kind: "sprout",
        title: "Sprout shielded address (retired)",
        privacy: "shielded",
        network: "mainnet",
        encoding: "Base58Check",
        memo: true,
        length: text.length,
        summary: "The first shielded pool. It no longer accepts new deposits; funds can only be moved out.",
      };
    }
    return { valid: false, reason: "The checksum is fine, but this isn't a Zcash address type." };
  }

  return { valid: false, reason: "This doesn't look like a Zcash address." };
}
