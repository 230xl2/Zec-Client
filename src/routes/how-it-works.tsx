import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { HowItWorks } from "@/components/site/HowItWorks";

const TITLE = "How it works — Zec Client";
const DESCRIPTION = "Design sketches for syncing the Zcash chain, verifying shielded proofs and serving wallets privately.";

export const Route = createFileRoute("/how-it-works")({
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
  component: HowItWorksPage,
});

function HowItWorksPage() {
  return (
    <SiteLayout>
      <HowItWorks />
    </SiteLayout>
  );
}
