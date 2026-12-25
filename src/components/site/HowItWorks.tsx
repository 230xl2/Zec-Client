import { useState } from "react";
import { FileCode2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Sync the chain",
    body: "The client connects to Zcash peers, downloads block headers and follows the chain with the most accumulated work.",
    file: "sync.rs",
    code: `async fn sync_headers(
    peers: &PeerSet,
    chain: &mut Chain,
) -> Result<Height> {
    loop {
        let locator = chain.block_locator();
        let headers = peers.best().get_headers(locator).await?;
        if headers.is_empty() {
            return Ok(chain.tip_height());
        }
        for header in headers {
            // Equihash solution and difficulty target
            header.check_proof_of_work()?;
            chain.extend(header)?;
        }
    }
}`,
  },
  {
    title: "Verify shielded proofs",
    body: "Every shielded transaction carries a zero-knowledge proof. The client checks it without learning sender, receiver or amount.",
    file: "verify.rs",
    code: `fn verify_orchard(
    bundle: &OrchardBundle,
    anchors: &AnchorSet,
) -> Result<()> {
    // The note commitment tree root must be one we have seen
    if !anchors.contains(bundle.anchor()) {
        return Err(Invalid::UnknownAnchor);
    }
    // No note may be spent twice
    for nullifier in bundle.nullifiers() {
        ensure_unspent(nullifier)?;
    }
    // One Halo 2 proof covers every action in the bundle
    bundle.proof().verify(&VERIFYING_KEY, bundle.public_inputs())
}`,
  },
  {
    title: "Serve wallets privately",
    body: "Wallets ask for compact blocks and scan them on the device. The node never sees viewing keys or balances.",
    file: "serve.rs",
    code: `async fn compact_blocks(
    range: HeightRange,
    store: &Store,
) -> Stream<CompactBlock> {
    store
        .blocks(range)
        .map(|block| CompactBlock {
            height: block.height,
            hash: block.hash(),
            // Only what a wallet needs to trial-decrypt
            outputs: block.shielded_outputs().map(compact).collect(),
            nullifiers: block.nullifiers().collect(),
        })
        .into_stream()
}`,
  },
] as const;

const TOKEN =
  /(\/\/.*$|"[^"]*"|\b(?:async|await|fn|let|mut|loop|for|in|if|return|Ok|Err)\b|\b[A-Z][A-Za-z0-9_]*\b)/g;
const KEYWORD = /^(?:async|await|fn|let|mut|loop|for|in|if|return|Ok|Err)$/;

function Line({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, i) => {
        const cls = part.startsWith("//")
          ? "text-code-muted italic"
          : part.startsWith('"')
            ? "text-code-string"
            : KEYWORD.test(part)
              ? "text-code-keyword"
              : /^[A-Z]/.test(part) && i % 2 === 1
                ? "text-code-type"
                : undefined;
        return (
          <span key={i} className={cls}>
            {part}
          </span>
        );
      })}
    </>
  );
}

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const step = STEPS[active] ?? STEPS[0];

  return (
    <section id="how" className="scroll-mt-20 px-5 py-20 sm:px-10">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <p className="section-label mb-3">// Under the hood</p>
          <h2 className="h-section">How it works</h2>
          <div className="mt-8 flex flex-col gap-1" role="tablist" aria-label="How it works steps">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={cn(
                  "flex items-baseline gap-4 border-l-2 border-transparent px-4 py-3 text-left transition-colors",
                  i === active ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                )}
              >
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                <span className={cn("text-lg font-semibold", i === active && "text-link")}>
                  {s.title}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-6 max-w-md px-4 text-muted-foreground">{step.body}</p>
        </div>

        <div
          role="tabpanel"
          className="min-w-0 overflow-hidden border border-code-border bg-code text-code-foreground shadow-card"
        >
          <div className="flex items-center justify-between border-b border-code-border px-5 py-3.5">
            <span className="flex items-center gap-2 font-mono text-sm">
              <FileCode2 className="size-4 text-code-muted" />
              {step.file}
            </span>
            <span className="rounded-full border border-code-border px-2.5 py-0.5 font-mono text-[11px] text-code-muted">
              design sketch
            </span>
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-7">
            <code>
              {step.code.split("\n").map((line, i) => (
                <div key={i}>
                  <Line text={line} />
                  {line === "" ? "\n" : null}
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </section>
  );
}
