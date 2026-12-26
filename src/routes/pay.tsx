import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { PayPanel } from "@/components/site/MorePanels";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Pay — Zcash payment request links";
const DESCRIPTION = "Build a ZIP 321 payment request link for a Zcash address with an amount and a memo, checked in your browser.";

export const Route = createFileRoute("/pay")({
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
  component: PayPage,
});

function PayPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.pay}>
      <PayPanel />
    </ToolPage>
  );
}
