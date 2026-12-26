import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { MiningPanel } from "@/components/site/MorePanels";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Mining — Zcash mining calculator";
const DESCRIPTION = "Enter a hashrate to estimate your share of the Zcash network and expected ZEC and dollars per day at the live reward and price.";

export const Route = createFileRoute("/mining")({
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
  component: MiningPage,
});

function MiningPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.mining}>
      <MiningPanel />
    </ToolPage>
  );
}
