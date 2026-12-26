import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CURRENT_STAGE, ROADMAP } from "./Roadmap";
import { TOOLS } from "./tool-data";

const VERSION = "Version 0.1 · Draft · December 2026";

type Section = { id: string; title: string; body: ReactNode };

const P = ({ children }: { children: ReactNode }) => <p className="leading-relaxed text-foreground/85">{children}</p>;

const List = ({ items }: { items: [string, string][] }) => (
  <dl className="border-t">
    {items.map(([term, detail]) => (
      <div key={term} className="grid gap-1 border-b py-3 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
        <dt className="label-caps text-[15px] text-link">{term}</dt>
        <dd className="min-w-0 leading-relaxed text-foreground/85">{detail}</dd>
      </div>
    ))}
  </dl>
);

const SECTIONS: Section[] = [
  {
    id: "abstract",
    title: "Abstract",
    body: (
      <>
        <P>
          Zec Client is an independent Zcash project with two parts. The first is a toolkit that works today: ten
          small tools that read live Zcash mainnet data and check what can be checked on the reader's own device.
          The second is a full node, a program that downloads and verifies the whole Zcash chain by itself, which
          is still at the design stage.
        </P>
        <P>
          This paper explains why another client is worth building, what the toolkit does and does not verify, how
          the node is designed, and the order in which it will be built. It describes software. It is not an offer
          of any token or investment.
        </P>
      </>
    ),
  },
  {
    id: "motivation",
    title: "Why an independent client",
    body: (
      <>
        <P>
          A blockchain is only as trustworthy as the software that checks it. Zcash today is validated almost
          entirely by two node programs, zcashd and Zebra. When most of a network runs the same code, a single bug
          in that code can become a bug in the network.
        </P>
        <P>
          Each independent implementation is a second opinion on the rules. Where two programs written by different
          people disagree about a block, a hidden mistake has been found, in one of them or in the written
          specification. Zec Client aims to be one more such opinion: small enough to read, written from the
          published protocol specification and the ZIPs, and open about what it has and has not verified.
        </P>
      </>
    ),
  },
  {
    id: "principles",
    title: "Design principles",
    body: (
      <List
        items={[
          ["Verify everything", "Check results locally whenever the maths allows it, instead of trusting a server's answer."],
          ["Reveal nothing", "Keep addresses, keys and balances on the user's device. A tool that can run offline does."],
          ["Stay small", "Prefer code a single person can read in an afternoon over features nobody can audit."],
          ["Say what is true", "Every tool states what it checks, what it takes on trust and what is not built yet."],
        ]}
      />
    ),
  },
  {
    id: "toolkit",
    title: "The toolkit today",
    body: (
      <>
        <P>
          Each tool has its own page and runs in the browser. Calculations use the published Zcash rules: the ZIP
          317 fee rule, the block reward schedule since the Blossom upgrade, and the ZIP 321 payment link format.
        </P>
        <dl className="border-t">
          {TOOLS.map((tool) => (
            <div key={tool.id} className="grid gap-1 border-b py-3 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
              <dt>
                <Link to={tool.path} className="label-caps text-[15px] text-link underline underline-offset-4">
                  {tool.name}
                </Link>
              </dt>
              <dd className="min-w-0 leading-relaxed text-foreground/85">{tool.body}</dd>
            </div>
          ))}
        </dl>
      </>
    ),
  },
  {
    id: "trust",
    title: "Data and trust model",
    body: (
      <>
        <P>
          Until the node exists, live figures come from one outside source, the public Blockchair API. The toolkit
          is explicit about the line between what it verifies and what it trusts.
        </P>
        <List
          items={[
            [
              "Checked locally",
              "Address formats and checksums, that a block hash is under its difficulty target, that headers are consecutive, transaction fees, the reward schedule, supply issued and payment links.",
            ],
            [
              "Taken on trust",
              "That the headers, blocks, transactions, hashrate and price returned by the data source are the real ones. The Equihash solution in each header is not re-verified yet.",
            ],
            [
              "Never sent",
              "An address typed into Zec Shield or Zec Pay is decoded in the browser and is not sent to any server. A block or transaction ID typed into Zec Scan is sent to the data source to be looked up.",
            ],
          ]}
        />
        <P>
          Answers from the data source are saved briefly and reused, so the site stays inside the source's request
          limits, and each figure shows when it was last refreshed.
        </P>
      </>
    ),
  },
  {
    id: "architecture",
    title: "Node architecture",
    body: (
      <>
        <P>The full node is designed as four layers, each usable before the next one exists.</P>
        <List
          items={[
            [
              "1. Header sync",
              "Connect to Zcash peers, download block headers, verify each Equihash solution and difficulty target, and follow the chain with the most accumulated work.",
            ],
            [
              "2. Transparent validation",
              "Check every transparent input, output and script, and the block-level rules: sizes, rewards and funding outputs.",
            ],
            [
              "3. Shielded validation",
              "Verify the zero-knowledge proofs in every shielded transaction (Groth16 for Sapling, Halo 2 for Orchard), track the note commitment trees and reject any note spent twice. The node learns that a payment is valid without learning sender, receiver or amount.",
            ],
            [
              "4. Wallet service",
              "Serve compact blocks to light wallets, which scan them on the user's device. The node never sees viewing keys or balances.",
            ],
          ]}
        />
        <P>
          The sketches on the <Link to="/how-it-works" className="text-link underline underline-offset-4">How it works</Link>{" "}
          page show the intended shape of the first three steps. They are design sketches, not shipped code.
        </P>
      </>
    ),
  },
  {
    id: "agents",
    title: "Agent interface",
    body: (
      <>
        <P>
          AI agents increasingly look things up on a user's behalf. Zec MCP offers nine of the tools through the
          Model Context Protocol, so an agent can ask for network figures, check an address, look up a block,
          estimate a fee or build a payment link in a structured way instead of scraping a web page.
        </P>
        <P>
          The interface is read-only and needs no login, because it returns only public Zcash data. It cannot hold
          keys, sign or send a transaction. The same tools can be tried by hand in the{" "}
          <Link to="/mcp-console" className="text-link underline underline-offset-4">Zec MCP console</Link>.
        </P>
      </>
    ),
  },
  {
    id: "roadmap",
    title: "Roadmap",
    body: (
      <>
        <P>
          The node is at stage M{CURRENT_STAGE} of M{ROADMAP.length - 1}. Stages are finished in order, and none
          has a promised date.
        </P>
        <List items={ROADMAP.map((stage) => [`${stage.id} · ${stage.title}`, stage.body] as [string, string])} />
      </>
    ),
  },
  {
    id: "limits",
    title: "Risks and limits",
    body: (
      <List
        items={[
          ["No node yet", "Nothing in this project validates the chain by itself today. Do not rely on it to protect funds."],
          ["One data source", "If the public data source is wrong, slow or unavailable, the live figures are too."],
          ["Estimates", "Halving dates, mining earnings and dollar values are estimates that move with block times, hashrate and price."],
          ["Unaudited", "The code has had no independent security review. A review is part of the final roadmap stage."],
          ["Rules change", "Zcash network upgrades can change fees, rewards and funding. The tools follow the rules in force when they were written."],
        ]}
      />
    ),
  },
  {
    id: "disclaimer",
    title: "Disclaimer",
    body: (
      <P>
        Zec Client is an independent project. It is not affiliated with Electric Coin Co., the Zcash Foundation or
        Zcash Community Grants. This paper is a description of software under development and may change. Nothing
        in it is financial, legal or investment advice, and nothing in it promises the value of any asset.
      </P>
    ),
  },
];

/** Prints with the light palette so the text stays readable on paper, then restores the reader's theme. */
function printPaper() {
  const root = document.documentElement;
  const wasDark = root.classList.contains("dark");
  root.classList.remove("dark");
  root.classList.add("light");
  window.print();
  root.classList.toggle("dark", wasDark);
  root.classList.toggle("light", !wasDark);
}

export function Whitepaper() {
  return (
    <article className="px-5 pt-8 pb-20 sm:px-10">
      <p className="section-label">// Whitepaper</p>
      <h1 className="mt-8 max-w-3xl text-[clamp(3.5rem,8vw,6.5rem)] leading-[0.88]">
        An Independent Client and Toolkit for Zcash
      </h1>
      <p className="label-caps mt-5 text-sm text-link">{VERSION}</p>
      <Button
        type="button"
        variant="outline"
        className="label-caps mt-6 h-10 px-4 text-base shadow-none print:hidden"
        onClick={printPaper}
      >
        <Printer /> Print or save as PDF
      </Button>

      <nav aria-label="Contents" className="mt-12 max-w-3xl border bg-card p-5 print:hidden">
        <p className="section-label mb-3">// Contents</p>
        <ol className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
          {SECTIONS.map((section, index) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="font-mono text-sm hover:text-link">
                <span className="text-muted-foreground">{String(index + 1).padStart(2, "0")}</span> {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-4 max-w-3xl">
        {SECTIONS.map((section, index) => (
          <section key={section.id} id={section.id} className="scroll-mt-20 pt-12">
            <p className="font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</p>
            <h2 className="mt-1 text-5xl leading-none">{section.title}</h2>
            <div className="mt-5 space-y-4">{section.body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
