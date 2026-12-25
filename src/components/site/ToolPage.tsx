import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PageIntro, SiteLayout } from "./SiteLayout";
import type { ToolInfo } from "./tool-data";

export function ToolPage({ tool, children }: { tool: ToolInfo; children: ReactNode }) {
  return (
    <SiteLayout>
      <PageIntro label="// The toolkit" title={tool.name} body={tool.body} status={tool.status} />
      <section className="px-5 pb-12 sm:px-10">
        <div className="max-w-5xl">{children}</div>
      </section>
      <div className="px-5 pb-20 sm:px-10">
        <Link to="/tools" className="label-caps inline-flex items-center gap-2 text-base text-link underline underline-offset-4">
          <ArrowLeft className="size-4" /> All tools
        </Link>
      </div>
    </SiteLayout>
  );
}
