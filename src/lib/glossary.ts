import type { PagePath } from "./site-search";

export type GlossaryTerm = {
  term: string;
  meaning: string;
  /** A tool or page where the idea can be tried. */
  see?: { path: PagePath; label: string };
};

/** Plain-language meanings for the Zcash words used around the site, in alphabetical order. */
export const GLOSSARY: GlossaryTerm[] = [
  { term: "Block", meaning: "A batch of transactions added to the chain together. Zcash aims for a new block every 75 seconds.", see: { path: "/scan", label: "Look up a block" } },
  { term: "Block header", meaning: "The short summary at the top of a block: its height, time, difficulty target and the hash of the block before it. Checking headers is the first step of following the chain.", see: { path: "/client", label: "Sync headers" } },
  { term: "Block reward", meaning: "The new ZEC created with each block. Most goes to the miner and the rest to development funding.", see: { path: "/halving", label: "See the reward" } },
  { term: "Blossom", meaning: "The 2019 network upgrade that shortened the time between blocks from 150 to 75 seconds and halved the reward per block to match." },
  { term: "Coinbase transaction", meaning: "The first transaction in every block. It has no sender: it creates the block reward and pays it out." },
  { term: "Confirmation", meaning: "Each block mined on top of the one holding a transaction counts as one more confirmation. More confirmations make a payment harder to undo." },
  { term: "Difficulty", meaning: "How hard it is to find a valid block. The network adjusts it so blocks keep arriving at the target pace as miners join or leave." },
  { term: "Equihash", meaning: "The proof-of-work puzzle Zcash miners solve. Hashrate is counted in solutions per second (Sol/s).", see: { path: "/mining", label: "Estimate mining" } },
  { term: "Full node", meaning: "Software that downloads and checks every block itself instead of trusting someone else's answer. Zec Client is being designed as one.", see: { path: "/how-it-works", label: "How it works" } },
  { term: "Halving", meaning: "The block reward is cut in half every 1,680,000 blocks, roughly every four years, so new ZEC arrives ever more slowly.", see: { path: "/halving", label: "Halving countdown" } },
  { term: "MCP", meaning: "Model Context Protocol: a standard way for AI agents to call tools. Zec MCP offers the site's tools to agents.", see: { path: "/mcp-console", label: "Open the console" } },
  { term: "Memo", meaning: "A private note of up to 512 bytes attached to a shielded payment. Only the receiver can read it.", see: { path: "/pay", label: "Add a memo" } },
  { term: "Mempool", meaning: "Transactions that have been broadcast but are still waiting to be included in a block.", see: { path: "/network", label: "Live network" } },
  { term: "Orchard", meaning: "The newest shielded pool, added in 2022. It needs no trusted setup and is reached through unified addresses." },
  { term: "Sapling", meaning: "The shielded pool added in 2018, with addresses that start with zs. It made private payments fast enough for phones." },
  { term: "Shielded address", meaning: "An address whose payments hide the sender, the receiver and the amount on the public chain.", see: { path: "/shield", label: "Check an address" } },
  { term: "Shielded pool", meaning: "All the ZEC held at shielded addresses of one kind. Only the total moving in or out of a pool is public, not who holds what.", see: { path: "/scan", label: "See shielded flow" } },
  { term: "Sprout", meaning: "The original shielded pool from 2016, with addresses that start with zc. It is retired; wallets no longer send new funds into it." },
  { term: "Supply cap", meaning: "No more than 21 million ZEC can ever exist, the same limit as Bitcoin.", see: { path: "/supply", label: "Supply so far" } },
  { term: "TEX address", meaning: "A transparent address in a special wrapper that asks wallets to pay it only from transparent funds. Some exchanges use them for deposits." },
  { term: "Transparent address", meaning: "An address that starts with t and works like a Bitcoin address: the sender, receiver and amount are public.", see: { path: "/shield", label: "Check an address" } },
  { term: "Unified address", meaning: "One address, starting with u1, that bundles receivers for several pools. The paying wallet picks the most private one it supports.", see: { path: "/shield", label: "Check an address" } },
  { term: "Viewing key", meaning: "A key that lets someone see the payments of a shielded address without being able to spend from it. Useful for audits and accounting." },
  { term: "Zatoshi", meaning: "The smallest amount of ZEC: one hundred-millionth of a coin. 1 ZEC is 100,000,000 zatoshis.", see: { path: "/convert", label: "Convert amounts" } },
  { term: "ZIP", meaning: "Zcash Improvement Proposal: a numbered document that specifies how part of Zcash works or should change." },
  { term: "ZIP 317", meaning: "The rule for the standard transaction fee: 5,000 zatoshis per action, with a minimum of two actions.", see: { path: "/fee", label: "Estimate a fee" } },
  { term: "ZIP 321", meaning: "The format for payment request links that start with zcash: and can carry an amount, a memo and a note.", see: { path: "/pay", label: "Build a payment link" } },
  { term: "zk-SNARK", meaning: "A short mathematical proof that a transaction follows the rules, without revealing the details. It is what makes shielded payments possible." },
];

/** Terms whose name or meaning contains every word typed. Empty text returns them all. */
export function filterGlossary(text: string, terms: GlossaryTerm[] = GLOSSARY): GlossaryTerm[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return terms;
  return terms.filter((entry) => {
    const haystack = `${entry.term} ${entry.meaning}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
