import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { FeePanel } from "@/components/site/CalcPanels";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Fee — Zcash transaction fee estimator";
const DESCRIPTION = "Estimate the standard Zcash transaction fee under ZIP 317 from a transaction's transparent, Sapling and Orchard parts.";

export const Route = createFileRoute("/fee")({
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
  component: FeePage,
});

function FeePage() {
  return (
    <ToolPage tool={TOOL_BY_ID.fee}>
      <FeePanel />
    </ToolPage>
  );
}
