import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Roadmap } from "@/components/site/Roadmap";

const TITLE = "Roadmap — Zec Client";
const DESCRIPTION = "The Zec Client development stages, from design and header sync to shielded validation and mainnet readiness.";

export const Route = createFileRoute("/roadmap")({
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
  component: RoadmapPage,
});

function RoadmapPage() {
  return (
    <SiteLayout>
      <Roadmap />
    </SiteLayout>
  );
}
