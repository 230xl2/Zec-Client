import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PageIntro, SiteLayout } from "./SiteLayout";
import { TOOLS, type ToolInfo } from "./tool-data";

const two = (n: number) => String(n).padStart(2, "0");

export function ToolPage({ tool, children }: { tool: ToolInfo; children: ReactNode }) {
  const index = TOOLS.findIndex((t) => t.id === tool.id);
  const previous = index > 0 ? TOOLS[index - 1] : undefined;
  const next = index >= 0 ? TOOLS[index + 1] : undefined;

  return (
    <SiteLayout>
      <PageIntro
        label={index >= 0 ? `// Tool ${two(index + 1)} of ${two(TOOLS.length)}` : "// The toolkit"}
        title={tool.name}
        body={tool.body}
        status={tool.status}
      />
      <section className="px-5 pb-12 sm:px-10">
        <div className="max-w-5xl">{children}</div>
      </section>
      <nav aria-label="More tools" className="px-5 pb-20 sm:px-10">
        <div className="grid max-w-5xl gap-px border bg-border sm:grid-cols-2">
          {previous ? (
            <Link to={previous.path} className="group bg-background p-5 transition-colors hover:bg-card">
              <span className="label-caps flex items-center gap-2 text-sm text-muted-foreground">
                <ArrowLeft className="size-4" /> Previous tool
              </span>
              <span className="mt-2 block font-display text-3xl leading-none group-hover:text-link">{previous.name}</span>
            </Link>
          ) : (
            <span className="hidden bg-background sm:block" />
          )}
          {next ? (
            <Link to={next.path} className="group bg-background p-5 transition-colors hover:bg-card sm:text-right">
              <span className="label-caps flex items-center gap-2 text-sm text-muted-foreground sm:justify-end">
                Next tool <ArrowRight className="size-4" />
              </span>
              <span className="mt-2 block font-display text-3xl leading-none group-hover:text-link">{next.name}</span>
            </Link>
          ) : (
            <span className="hidden bg-background sm:block" />
          )}
        </div>
        <Link
          to="/tools"
          className="label-caps mt-6 inline-flex items-center gap-2 text-base text-link underline underline-offset-4"
        >
          <ArrowLeft className="size-4" /> All tools
        </Link>
      </nav>
    </SiteLayout>
  );
}
