import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { HalvingPanel } from "@/components/site/CalcPanels";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Halving — Zcash halving countdown";
const DESCRIPTION = "The current Zcash block reward, the blocks left until the next halving and an estimated date.";

export const Route = createFileRoute("/halving")({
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
  component: HalvingPage,
});

function HalvingPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.halving}>
      <HalvingPanel />
    </ToolPage>
  );
}
