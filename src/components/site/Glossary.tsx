import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { GLOSSARY, filterGlossary } from "@/lib/glossary";

/** `query` is the filter text, kept in the page address; `onQuery` changes it. */
export function Glossary({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  const terms = filterGlossary(query);

  return (
    <section className="px-5 pb-20 sm:px-10">
      <div className="max-w-5xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            aria-label="Filter the glossary"
            placeholder="Filter, such as memo or halving"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="h-10 rounded-none font-mono text-sm sm:max-w-sm md:text-sm"
          />
          <p role="status" className="font-mono text-xs text-muted-foreground" data-testid="glossary-count">
            {terms.length} of {GLOSSARY.length} terms
          </p>
        </div>
        {terms.length === 0 ? (
          <p className="mt-10 text-muted-foreground">
            No term matches “{query}”.{" "}
            <button type="button" className="text-link underline underline-offset-4" onClick={() => onQuery("")}>
              Show all terms
            </button>
          </p>
        ) : (
          <dl className="mt-8 border-t">
            {terms.map((entry) => (
              <div key={entry.term} className="grid gap-x-8 gap-y-2 border-b py-6 md:grid-cols-[14rem_minmax(0,1fr)]">
                <dt className="font-display text-3xl leading-none">{entry.term}</dt>
                <dd className="min-w-0">
                  <p className="leading-relaxed text-muted-foreground">{entry.meaning}</p>
                  {entry.see ? (
                    <Link
                      to={entry.see.path}
                      className="label-caps mt-3 inline-flex items-center gap-2 text-sm text-link underline underline-offset-4"
                    >
                      {entry.see.label} <ArrowRight className="size-4" />
                    </Link>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
