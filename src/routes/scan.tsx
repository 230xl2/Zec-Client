import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { ScanPanel } from "@/components/site/Toolbench";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Scan — Zcash block and transaction lookup";
const DESCRIPTION = "Look up a Zcash mainnet block or transaction and see shielded pool value movement.";

export const Route = createFileRoute("/scan")({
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
  component: ScanPage,
});

function ScanPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.scan}>
      <ScanPanel />
    </ToolPage>
  );
}
