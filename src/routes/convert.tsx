import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { ConvertPanel } from "@/components/site/CalcPanels";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Convert — ZEC, zatoshi and dollar converter";
const DESCRIPTION = "Convert between ZEC, zatoshis and US dollars at the live Zcash market price.";

export const Route = createFileRoute("/convert")({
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
  component: ConvertPage,
});

function ConvertPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.convert}>
      <ConvertPanel />
    </ToolPage>
  );
}
