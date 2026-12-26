import { createFileRoute } from "@tanstack/react-router";
import { ToolPage } from "@/components/site/ToolPage";
import { ScanPanel } from "@/components/site/Toolbench";
import { TOOL_BY_ID } from "@/components/site/tool-data";

const TITLE = "Zec Scan — Zcash block and transaction lookup";
const DESCRIPTION = "Look up a Zcash mainnet block or transaction and see shielded pool value movement.";

export const Route = createFileRoute("/scan")({
  // The lookup lives in the address (?q=…) so a result can be shared or bookmarked.
  validateSearch: (search: Record<string, unknown>): { q?: string | number } => {
    const q = search["q"];
    return typeof q === "string" || typeof q === "number" ? { q } : {};
  },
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
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();

  const onSearch = (text: string) => {
    const clean = text.trim().replace(/,/g, "");
    // Heights go in as numbers so the address reads ?q=3000000 rather than a quoted string.
    void navigate({ to: ".", search: clean === "" ? {} : { q: /^\d{1,9}$/.test(clean) ? Number(clean) : clean } });
  };

  return (
    <ToolPage tool={TOOL_BY_ID.scan}>
      <ScanPanel query={q === undefined ? "" : String(q)} onSearch={onSearch} />
    </ToolPage>
  );
}
