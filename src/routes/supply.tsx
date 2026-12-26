import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { SupplyPanel } from "@/components/site/MorePanels";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Supply — How much ZEC exists";
const DESCRIPTION = "ZEC issued so far, how much of the 21 million cap is left, daily issuance and the yearly inflation rate, from the live block height.";

export const Route = createFileRoute("/supply")({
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
  component: SupplyPage,
});

function SupplyPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.supply}>
      <SupplyPanel />
    </ToolPage>
  );
}
