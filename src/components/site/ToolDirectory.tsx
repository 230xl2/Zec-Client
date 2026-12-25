import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { TOOLS } from "./tool-data";

/** Links to the individual tool pages, shared by the home page and /tools. */
export function ToolDirectory() {
  return (
    <div className="px-5 pb-20 sm:px-10">
      <div className="border-t">
        {TOOLS.map((tool, index) => (
          <Link
            key={tool.id}
            to={tool.path}
            className="group grid gap-4 border-b py-8 transition-colors hover:bg-card sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-8"
          >
            <span className="font-display text-lg text-muted-foreground">#{index + 1}</span>
            <span className="min-w-0">
              <span className="block text-4xl leading-none transition-colors group-hover:text-link">
                {tool.name}
              </span>
              <span className="mt-3 block max-w-2xl leading-relaxed text-muted-foreground">
                {tool.body}
              </span>
              <span className="label-caps mt-4 block text-sm leading-snug text-link">{tool.status}</span>
            </span>
            <span className="label-caps inline-flex items-center gap-2 text-base text-link">
              Open tool <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
