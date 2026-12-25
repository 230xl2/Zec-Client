import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { ClientPanel } from "@/components/site/Toolbench";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Client — header sync";
const DESCRIPTION = "Fetch the newest Zcash block headers and check their order and proof-of-work target in your browser.";

export const Route = createFileRoute("/client")({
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
  component: ClientPage,
});

function ClientPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.client}>
      <ClientPanel />
    </ToolPage>
  );
}
