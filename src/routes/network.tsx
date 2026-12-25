import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { NetworkStats } from "@/components/site/NetworkStats";

const TITLE = "Network — Zec Client";
const DESCRIPTION = "Live Zcash mainnet height, hashrate, nodes, transactions and ZEC price, refreshed every minute.";

export const Route = createFileRoute("/network")({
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
  component: NetworkPage,
});

function NetworkPage() {
  return (
    <SiteLayout>
      <NetworkStats />
    </SiteLayout>
  );
}
