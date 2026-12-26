import { useState } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { ArrowRight, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProjectLink } from "@/components/site/Shell";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ToolDirectory } from "@/components/site/ToolDirectory";
import { SITE_LINKS } from "@/lib/site-links";
import keyArt from "@/assets/key-dither.png.asset.json";

const TITLE = "Zec Client | An independent take on Zcash";
const CA = "E6LZCrWqJTCG9ap3hFe956PRNkMgZ2Jyx2Btx3fBpump";
const DESCRIPTION =
  "Zec Client is an independent Zcash project with ten working tools: sync headers, check addresses, look up blocks, estimate fees, convert amounts, track the halving and supply, estimate mining, build payment links and run agent tools on live mainnet data.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const EXPLORE = [
  { to: "/network", label: "Network", body: "Live Zcash mainnet figures, refreshed every minute." },
  { to: "/how-it-works", label: "How it works", body: "The design sketches behind the full node." },
  { to: "/roadmap", label: "Roadmap", body: "The stages from design to mainnet readiness." },
  { to: "/whitepaper", label: "Whitepaper", body: "What Zec Client is, how it is built and what it does not do yet." },
  { to: "/glossary", label: "Glossary", body: "Zcash words such as shielded, memo and zatoshi, explained in plain language." },
] as const;

function Index() {
  const hydrated = useHydrated();
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copyCa() {
    try {
      await navigator.clipboard.writeText(CA);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  }

  return (
    <SiteLayout>
      <section className="px-5 pt-8 pb-16 sm:px-10">
        <p className="section-label">// Overview</p>
        <h1 className="mt-10 max-w-3xl text-[clamp(4rem,10vw,7.5rem)] leading-[0.86]">
          Verify Everything. Reveal Nothing.
        </h1>
        <p className="mt-8 max-w-xl text-lg leading-relaxed">
          Zec Client is an independent take on Zcash: a full node in the making, plus ten
          tools for addresses, blocks, fees, supply, mining, payments and AI agents. Each tool has
          its own page and already does something useful on live mainnet data.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button asChild className="label-caps h-10 px-4 text-base shadow-none">
            <Link to="/tools">
              Open the tools <ArrowRight />
            </Link>
          </Button>
          <Link to="/network" className="label-caps text-base text-link underline underline-offset-4">
            See the live network
          </Link>
        </div>
        <div className="mt-8 max-w-xl border bg-card p-4">
          <p className="section-label mb-3">// CA</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <code className="min-w-0 break-all text-sm text-foreground">{CA}</code>
            <Button type="button" variant="outline" size="icon" aria-label="Copy CA" disabled={!hydrated} onClick={copyCa}>
              {copyStatus === "copied" ? <Check /> : <Copy />}
            </Button>
          </div>
          <p role="status" className="mt-2 text-xs text-muted-foreground">
            {copyStatus === "copied" ? "CA copied." : copyStatus === "error" ? "Couldn't copy. Select the CA above and copy it manually." : "Copy the full address."}
          </p>
        </div>
      </section>

      <div className="px-5 sm:px-10">
        <div className="relative aspect-[16/7] overflow-hidden bg-primary" role="img" aria-label="Engraving of a statue's hand reaching for a key">
          <div
            className="dither-art absolute inset-0"
            style={{ maskImage: `url(${keyArt.url})`, backgroundColor: "var(--primary-foreground)", maskPosition: "center" }}
          />
        </div>
      </div>

      <section id="tools" className="scroll-mt-20 px-5 pt-20 sm:px-10">
        <p className="section-label mb-3">// The toolkit</p>
        <h2 className="h-section">Ten Tools, Working Now</h2>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Open a tool to run it on its own page.
        </p>
      </section>
      <ToolDirectory />

      <section className="border-t px-5 py-20 sm:px-10">
        <p className="section-label mb-3">// Explore</p>
        <h2 className="h-section">Around the Project</h2>
        <div className="mt-8 grid gap-px border bg-border md:grid-cols-2">
          {EXPLORE.map((item) => (
            <Link key={item.to} to={item.to} className="group bg-background p-6 transition-colors hover:bg-card md:last:odd:col-span-2">
              <span className="flex items-center justify-between gap-4">
                <span className="text-3xl leading-none group-hover:text-link">{item.label}</span>
                <ArrowRight className="size-5 shrink-0 text-link transition-transform group-hover:translate-x-1" />
              </span>
              <span className="mt-3 block text-[15px] text-muted-foreground">{item.body}</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="links" className="scroll-mt-20 border-t px-5 py-20 sm:px-10">
        <p className="section-label mb-3">// Find the project</p>
        <h2 className="h-section">Code and Community</h2>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Read the code on GitHub and follow updates on X.
        </p>
        <ul className="mt-8 grid max-w-3xl gap-x-10 sm:grid-cols-2">
          {SITE_LINKS.map((link) => (
            <li key={link.id}>
              <ProjectLink link={link} />
            </li>
          ))}
        </ul>
      </section>
    </SiteLayout>
  );
}
