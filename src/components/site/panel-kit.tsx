import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, LoaderCircle, X } from "lucide-react";
import { fetchZcashStats } from "@/lib/zcash-stats";

/** Shared pieces of the tool panels: the frame, result rows, messages and formatting. */
export const int = new Intl.NumberFormat("en-US");
export const usd = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2 })}`;
export const shortHash = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`;
export const message = (error: unknown, fallback = "Something went wrong. Try again.") =>
  error instanceof Error ? error.message : fallback;

/** The current time, ticking; null until the page is running in the browser, so server and browser agree. */
export function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export const statsQuery = {
  queryKey: ["zcash-stats"],
  queryFn: fetchZcashStats,
  staleTime: 45_000,
  retry: 1,
  refetchOnWindowFocus: false,
} as const;

export const fieldClass =
  "h-10 min-w-0 border-code-border bg-transparent font-mono text-sm text-code-foreground placeholder:text-code-muted md:text-sm";
export const actionClass = "label-caps h-10 shrink-0 px-4 text-[15px]";
export const quietClass =
  "font-mono text-xs text-code-muted underline underline-offset-4 hover:text-code-foreground disabled:no-underline disabled:opacity-50";
export const noteClass = "font-mono text-[11px] leading-relaxed text-code-muted";
export const captionClass = "font-mono text-[11px] tracking-wider text-code-muted uppercase";
export const headlineClass = "font-display text-3xl leading-none text-code-keyword";

export function Frame({ file, note, children }: { file: string; note: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border border-code-border bg-code text-code-foreground shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-code-border px-4 py-3 font-mono text-xs">
        <span className="truncate">{file}</span>
        <span className="shrink-0 text-code-muted">{note}</span>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </div>
  );
}

export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? (
        <Check className="mt-0.5 size-4 shrink-0 text-live" />
      ) : (
        <X className="mt-0.5 size-4 shrink-0 text-destructive" />
      )}
      <span>{children}</span>
    </li>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="border-l-2 border-destructive pl-3 font-mono text-xs leading-relaxed text-code-foreground">
      {children}
    </p>
  );
}

export function Waiting({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 font-mono text-xs text-code-muted">
      <LoaderCircle className="size-3.5 animate-spin" />
      {children}
    </p>
  );
}

export function Busy({ pending }: { pending: boolean }) {
  return pending ? <LoaderCircle className="animate-spin" /> : null;
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-5 gap-y-1.5 font-mono text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-code-muted max-sm:mt-1.5 max-sm:first:mt-0">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A small "copy" link that confirms in place and resets after a moment. */
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("error");
    }
  };

  return (
    <button type="button" className={`${quietClass} inline-flex shrink-0 items-center gap-1.5`} onClick={copy}>
      {state === "copied" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "error" ? "Couldn't copy — select it instead" : label}
      </span>
    </button>
  );
}

/** A long value, such as a hash, with a copy link beside it. */
export function Copyable({ value, children }: { value: string; children?: ReactNode }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="min-w-0 break-all">{children ?? value}</span>
      <CopyButton value={value} />
    </span>
  );
}
