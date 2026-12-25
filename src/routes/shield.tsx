import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { ShieldPanel } from "@/components/site/Toolbench";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Shield — check a Zcash address";
const DESCRIPTION = "Check whether a Zcash address is valid and whether it is transparent, shielded or unified, locally in your browser.";

export const Route = createFileRoute("/shield")({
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
  component: ShieldPage,
});

function ShieldPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.shield}>
      <ShieldPanel />
    </ToolPage>
  );
}
