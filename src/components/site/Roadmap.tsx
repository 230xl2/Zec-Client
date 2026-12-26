import { cn } from "@/lib/utils";

export const ROADMAP = [
  { id: "M0", title: "Design and spec", body: "Architecture, scope and test plan, written in the open." },
  { id: "M1", title: "Header sync", body: "Connect to peers and follow the best chain of headers." },
  { id: "M2", title: "Transparent validation", body: "Check transparent transactions and block rules in full." },
  { id: "M3", title: "Shielded validation", body: "Verify Sapling and Orchard proofs for every block." },
  { id: "M4", title: "Wallet interface", body: "Serve compact blocks to light wallets." },
  { id: "M5", title: "Mainnet ready", body: "Independent review and long-running tests against mainnet." },
];
export const CURRENT_STAGE = 0;

export function Roadmap() {
  return (
    <section id="roadmap" className="scroll-mt-20 border-t px-5 py-20 sm:px-10">
      <p className="section-label mb-3">// Development log</p>
      <h1 className="h-section">Roadmap</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">
        The full node is a research project, at stage M{CURRENT_STAGE} of M{ROADMAP.length - 1}.
        Nothing here is ready to hold real funds.
      </p>
      <ol className="mt-10 grid gap-px border bg-border sm:grid-cols-2 xl:grid-cols-3">
        {ROADMAP.map((stage, i) => {
          const current = i === CURRENT_STAGE;
          return (
            <li key={stage.id} className={cn("p-6", current ? "bg-accent" : "bg-background")}>
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "label-caps px-1.5 py-1 text-sm",
                    current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {stage.id}
                </span>
                <span className="label-caps text-sm text-muted-foreground">
                  {current ? "In progress" : "Up next"}
                </span>
              </div>
              <h2 className="mt-5 text-3xl leading-none">{stage.title}</h2>
              <p className="mt-2 text-[15px] text-muted-foreground">{stage.body}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
