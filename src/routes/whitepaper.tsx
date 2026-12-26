import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Whitepaper } from "@/components/site/Whitepaper";

const TITLE = "Whitepaper — Zec Client";
const DESCRIPTION =
  "The Zec Client whitepaper: why Zcash needs independent clients, what the toolkit does today, how the full node is designed and what is not built yet.";

export const Route = createFileRoute("/whitepaper")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WhitepaperPage,
});

function WhitepaperPage() {
  return (
    <SiteLayout>
      <Whitepaper />
    </SiteLayout>
  );
}
