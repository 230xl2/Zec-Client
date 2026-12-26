import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteLayout } from "@/components/site/SiteLayout";
import { ToolDirectory } from "@/components/site/ToolDirectory";

const TITLE = "Tools — Zec Client";
const DESCRIPTION = "Open Zec Client, Shield, Scan, Fee, Convert, Halving, Supply, Mining, Pay and MCP: ten Zcash tools that run on live mainnet data.";

export const Route = createFileRoute("/tools")({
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
  component: ToolsPage,
});

function ToolsPage() {
  return (
    <SiteLayout>
      <PageIntro
        label="// The toolkit"
        title="Ten Tools, Working Now"
        body="Each tool has its own page. Run a header sync, classify an address, look up a block, estimate a fee, convert an amount, track the halving and the supply, estimate mining earnings, build a payment link or call the agent tools."
      />
      <ToolDirectory />
    </SiteLayout>
  );
}
