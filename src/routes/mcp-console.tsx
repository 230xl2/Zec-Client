import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { McpPanel } from "@/components/site/Toolbench";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec MCP — Zcash tools for AI agents";
const DESCRIPTION = "Run the Zcash MCP tools in a browser console, or connect external AI agents to the public /mcp endpoint after publishing.";

export const Route = createFileRoute("/mcp-console")({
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
  component: McpPage,
});

function McpPage() {
  return (
    <ToolPage tool={TOOL_BY_ID.mcp}>
      <McpPanel />
    </ToolPage>
  );
}
