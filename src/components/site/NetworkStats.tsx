import { useQuery } from "@tanstack/react-query";
import { blockPulse, clockTime } from "@/lib/countdown";
import { TARGET_SPACING_SECONDS } from "@/lib/zcash-halving";
import { fetchZcashStats, formatHashrate, secondsSince } from "@/lib/zcash-stats";
import { useNow } from "./panel-kit";

const int = new Intl.NumberFormat("en-US");
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function ago(seconds: number | null): string {
  if (seconds === null) return "";
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  return `${Math.round(seconds / 3600)} h ago`;
}

/** A live clock since the newest known block, against the pace the network aims for. */
function BlockPulse({ bestBlockTime }: { bestBlockTime: string }) {
  const now = useNow();
  const seconds = now === null ? null : secondsSince(bestBlockTime, now);
  if (seconds === null) return null;
  const pulse = blockPulse(seconds);
  return (
    <div className="mt-10 border bg-background p-5 sm:p-6" data-testid="block-pulse">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Since the last block</p>
        <p className="font-mono text-xs text-muted-foreground">
          {pulse.overdue
            ? `Running past the ${TARGET_SPACING_SECONDS}s target, which is normal now and then`
            : `A new block is expected about every ${TARGET_SPACING_SECONDS}s`}
        </p>
      </div>
      <p role="timer" aria-label="Time since the last block" className="mt-3 font-display text-4xl tabular-nums sm:text-5xl">
        {clockTime(seconds)}
      </p>
      <div className="mt-4 h-2 border" aria-hidden="true">
        <div
          className={pulse.overdue ? "h-full bg-muted-foreground" : "h-full bg-primary"}
          style={{ width: `${pulse.progress * 100}%` }}
        />
      </div>
    </div>
  );
}

export function NetworkStats() {
  const { data, isError } = useQuery({
    queryKey: ["zcash-stats"],
    queryFn: fetchZcashStats,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
    staleTime: 45_000,
    retry: 1,
  });

  const cells = [
    {
      label: "Block height",
      value: data ? int.format(data.height) : null,
      note: data ? `Last block ${ago(secondsSince(data.bestBlockTime, data.fetchedAt))}` : "",
    },
    { label: "Blocks, 24h", value: data ? int.format(data.blocks24h) : null, note: data && data.blocks24h > 0 ? `About one every ${Math.round(86400 / data.blocks24h)}s` : "" },
    {
      label: "Transactions, 24h",
      value: data ? int.format(data.transactions24h) : null,
      note: data ? `${int.format(data.mempoolTransactions)} waiting in mempool` : "",
    },
    { label: "Network hashrate", value: data ? formatHashrate(data.hashrate) : null, note: data && data.difficulty > 0 ? `24h average · difficulty ${compact.format(data.difficulty)}` : "Equihash, 24h average" },
    { label: "Reachable nodes", value: data ? int.format(data.nodes) : null, note: "Seen by Blockchair" },
    {
      label: "ZEC price",
      value: data ? usd.format(data.priceUsd) : null,
      note: data
        ? `${data.priceChange24h >= 0 ? "+" : ""}${data.priceChange24h.toFixed(1)}% in 24h · market cap ${compactUsd.format(data.marketCapUsd)}`
        : "",
    },
  ];

  return (
    <section id="network" className="scroll-mt-20 border-y bg-card">
      <div className="px-5 py-20 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-label mb-3">// Network</p>
            <h2 className="h-section">Zcash, right now</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Live figures from Zcash mainnet, refreshed every minute. This is the network Zec
              Client is being built to follow.
            </p>
          </div>
          <span className="flex items-center gap-2 border px-3 py-1.5 font-mono text-xs text-muted-foreground">
            <span
              className={
                isError || data?.stale ? "size-2 rounded-full bg-destructive" : "size-2 rounded-full bg-live"
              }
            />
            {isError
              ? "Live data unavailable"
              : data
                ? data.stale
                  ? "Saved figures · mainnet"
                  : "Live · mainnet"
                : "Connecting…"}
          </span>
        </div>

        {data ? <BlockPulse bestBlockTime={data.bestBlockTime} /> : null}

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden border bg-border lg:grid-cols-3">
          {cells.map((cell) => (
            <div key={cell.label} className="bg-background p-5 sm:p-6">
              <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                {cell.label}
              </dt>
              <dd
                className="mt-3 font-display text-4xl tabular-nums sm:text-5xl"
                data-testid={`stat-${cell.label}`}
              >
                {cell.value ?? <span className="text-muted-foreground/50">—</span>}
              </dd>
              <p className="mt-2 min-h-5 text-sm text-muted-foreground">{cell.note}</p>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Data from the public Blockchair API.{" "}
          {data ? (
            <span data-testid="stats-refreshed">
              Last refreshed at <time dateTime={new Date(data.fetchedAt).toISOString()}>{clock.format(data.fetchedAt)}</time>
              {data.stale
                ? ". The data source is limiting requests, so these are the last saved figures."
                : ". Figures are saved for 45 seconds to stay within the data source's limits."}
            </span>
          ) : null}
        </p>
      </div>
    </section>
  );
}
