import { createFileRoute } from "@tanstack/react-router";
import { Glossary } from "@/components/site/Glossary";
import { PageIntro, SiteLayout } from "@/components/site/SiteLayout";

const TITLE = "Glossary — Zec Client";
const DESCRIPTION = "Plain-language meanings for Zcash words: shielded and unified addresses, zatoshis, memos, halvings, ZIP 317 and more.";

export const Route = createFileRoute("/glossary")({
  // The filter lives in the address (?q=…) so a filtered list can be shared.
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q !== "" ? { q } : typeof q === "number" ? { q: String(q) } : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTIONS },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GlossaryPage,
});

function GlossaryPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <SiteLayout>
      <PageIntro
        label="// Glossary"
        title="The Words, Decoded"
        body="Short, plain meanings for the Zcash terms used around this site, with a link to the tool where each one shows up."
      />
      <Glossary
        query={q ?? ""}
        onQuery={(text) => void navigate({ to: ".", search: text === "" ? {} : { q: text }, replace: true })}
      />
    </SiteLayout>
  );
}
