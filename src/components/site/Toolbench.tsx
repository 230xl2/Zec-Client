import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { inspectAddress } from "@/lib/zcash-address";
import { checkHeaders, fetchRecentHeaders, formatZec, lookup } from "@/lib/zcash-chain";
import { MCP_TOOLS, buildRequest, callTool } from "@/lib/mcp-tools";
import { fetchZcashStats } from "@/lib/zcash-stats";

const int = new Intl.NumberFormat("en-US");
const short = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`;
const message = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Try again.");

export const fieldClass =
  "h-10 min-w-0 border-code-border bg-transparent font-mono text-sm text-code-foreground placeholder:text-code-muted md:text-sm";
const actionClass = "label-caps h-10 shrink-0 px-4 text-[15px]";
export const quietClass = "font-mono text-xs text-code-muted underline underline-offset-4 hover:text-code-foreground";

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

function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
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

function Busy({ pending }: { pending: boolean }) {
  return pending ? <LoaderCircle className="animate-spin" /> : null;
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1.5 font-mono text-xs">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-code-muted">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ClientPanel() {
  const sync = useMutation({ mutationFn: () => fetchRecentHeaders(8) });
  const headers = sync.data;
  const checks = headers ? checkHeaders(headers) : null;

  return (
    <Frame file="client / header-sync" note="mainnet">
      <div className="flex flex-wrap items-center gap-3">
        <Button className={actionClass} onClick={() => sync.mutate()} disabled={sync.isPending}>
          <Busy pending={sync.isPending} />
          {headers ? "Sync again" : "Sync latest headers"}
        </Button>
        <p className="font-mono text-xs text-code-muted">Fetches the newest 8 block headers and checks them here.</p>
      </div>
      {sync.isError ? <Problem>{message(sync.error)}</Problem> : null}
      {headers && checks ? (
        <div className="space-y-4" data-testid="client-result">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[26rem] font-mono text-xs">
              <thead className="text-left text-code-muted">
                <tr>
                  <th className="pb-2 font-normal">Height</th>
                  <th className="pb-2 font-normal">Hash</th>
                  <th className="pb-2 font-normal">Time (UTC)</th>
                  <th className="pb-2 text-right font-normal">Txs</th>
                </tr>
              </thead>
              <tbody>
                {headers.map((h) => (
                  <tr key={h.hash} className="border-t border-code-border">
                    <td className="py-1.5 text-code-keyword tabular-nums">{int.format(h.height)}</td>
                    <td className="py-1.5">{short(h.hash)}</td>
                    <td className="py-1.5 tabular-nums">{h.time.slice(11)}</td>
                    <td className="py-1.5 text-right tabular-nums">{h.transactions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-1.5 font-mono text-xs">
            <Verdict ok={checks.consecutive}>
              {checks.consecutive ? "Heights are consecutive, with no gaps" : "There is a gap in the heights"}
            </Verdict>
            <Verdict ok={checks.allUnderTarget}>
              {checks.allUnderTarget
                ? "Every hash is under its difficulty target"
                : "A hash is above its difficulty target"}
            </Verdict>
          </ul>
          {checks.averageSpacing !== null ? (
            <p className="font-mono text-xs text-code-muted">
              Average time between these blocks: {checks.averageSpacing}s
            </p>
          ) : null}
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        Headers come from the public Blockchair API. The Equihash solution itself is not re-verified here yet.
      </p>
    </Frame>
  );
}

const ADDRESS_EXAMPLES = [
  { label: "Transparent example", value: "t1M5ccnjmHZzuW3YtkcR1qK9w1ePfyNHRQc" },
  {
    label: "Shielded example",
    value: "zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz23",
  },
];

const PRIVACY_LABEL = {
  shielded: "Shielded: private on-chain",
  transparent: "Transparent: public on-chain",
  unified: "Unified: private when the wallet supports it",
} as const;

export function ShieldPanel() {
  const [address, setAddress] = useState("");
  const check = useMutation({ mutationFn: inspectAddress });
  const report = check.data;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    check.mutate(address);
  };

  return (
    <Frame file="shield / address-check" note="runs offline">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Zcash address"
          placeholder="Paste a Zcash address (t1…, zs1…, u1…)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className={fieldClass}
        />
        <Button type="submit" className={actionClass}>
          Check address
        </Button>
      </form>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {ADDRESS_EXAMPLES.map((example) => (
          <button
            key={example.label}
            type="button"
            className={quietClass}
            onClick={() => {
              setAddress(example.value);
              check.mutate(example.value);
            }}
          >
            {example.label}
          </button>
        ))}
      </div>
      {check.isError ? <Problem>{message(check.error)}</Problem> : null}
      {report && !report.valid ? <Problem>Not a valid Zcash address. {report.reason}</Problem> : null}
      {report?.valid ? (
        <div className="space-y-3 border-t border-code-border pt-4" data-testid="shield-result">
          <p className="font-display text-3xl leading-none text-code-keyword">{report.title}</p>
          <ul className="space-y-1.5 font-mono text-xs">
            <Verdict ok>Checksum is valid</Verdict>
            <Verdict ok>{PRIVACY_LABEL[report.privacy]}</Verdict>
            <Verdict ok>Network: {report.network}</Verdict>
          </ul>
          <p className="text-sm leading-relaxed text-code-foreground">{report.summary}</p>
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        Decoded in your browser. The address is not sent anywhere. Example addresses are made up for this page.
      </p>
    </Frame>
  );
}

function Delta({ zatoshi }: { zatoshi: number }) {
  if (zatoshi === 0) return <>No change</>;
  return (
    <>
      {formatZec(Math.abs(zatoshi))} ZEC {zatoshi > 0 ? "into" : "out of"} the shielded pools
    </>
  );
}

export function ScanPanel() {
  const [query, setQuery] = useState("");
  const client = useQueryClient();
  const search = useMutation({ mutationFn: lookup });
  const result = search.data;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    search.mutate(query);
  };

  const latest = useMutation({
    mutationFn: () => client.fetchQuery({ queryKey: ["zcash-stats"], queryFn: fetchZcashStats, staleTime: 45_000 }),
    onSuccess: (stats) => {
      setQuery(String(stats.height));
      search.mutate(String(stats.height));
    },
  });

  return (
    <Frame file="scan / lookup" note="mainnet">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Block height, block ID or transaction ID"
          placeholder="Block height or transaction ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className={fieldClass}
        />
        <Button type="submit" className={actionClass} disabled={search.isPending}>
          <Busy pending={search.isPending} />
          Look up
        </Button>
      </form>
      <button type="button" className={quietClass} onClick={() => latest.mutate()} disabled={latest.isPending}>
        Use the latest block
      </button>
      {latest.isError ? <Problem>{message(latest.error)}</Problem> : null}
      {search.isError ? <Problem>{message(search.error)}</Problem> : null}
      {result?.kind === "invalid" ? <Problem>{result.reason}</Problem> : null}
      {result?.kind === "not-found" ? (
        <Problem>Nothing on Zcash mainnet matches {result.query.length > 20 ? short(result.query) : result.query}.</Problem>
      ) : null}
      {result?.kind === "block" ? (
        <div className="space-y-3 border-t border-code-border pt-4" data-testid="scan-result">
          <p className="font-display text-3xl leading-none text-code-keyword">Block {int.format(result.height)}</p>
          <Facts
            rows={[
              ["Hash", result.hash],
              ["Mined", `${result.time} UTC`],
              ["Transactions", int.format(result.transactions)],
              ["Size", `${int.format(result.size)} bytes`],
              ["Miner", result.miner],
              ["Shielded flow", <Delta key="d" zatoshi={result.shieldedDelta} />],
              ["Proof of work", result.underTarget ? "Hash is under the difficulty target" : "Hash is above the target"],
            ]}
          />
        </div>
      ) : null}
      {result?.kind === "transaction" ? (
        <div className="space-y-3 border-t border-code-border pt-4" data-testid="scan-result">
          <p className="font-display text-3xl leading-none text-code-keyword">Transaction</p>
          <Facts
            rows={[
              ["ID", result.hash],
              ["Block", result.height > 0 ? int.format(result.height) : "Waiting in the mempool"],
              ["Time", `${result.time} UTC`],
              ["Transparent inputs", int.format(result.transparentInputs)],
              ["Transparent outputs", int.format(result.transparentOutputs)],
              ["Fee", `${formatZec(result.fee)} ZEC`],
              ["Shielded flow", <Delta key="d" zatoshi={result.shieldedDelta} />],
            ]}
          />
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        Looked up on the public Blockchair API. Shielded senders, receivers and amounts stay hidden.
      </p>
    </Frame>
  );
}

export function McpPanel() {
  const [name, setName] = useState(MCP_TOOLS[0]?.name ?? "");
  const [argument, setArgument] = useState("");
  const call = useMutation({
    mutationFn: (input: { name: string; argument: string }) => {
      const tool = MCP_TOOLS.find((t) => t.name === input.name);
      if (!tool) throw new Error("Pick a tool first.");
      return callTool(tool, input.argument);
    },
  });
  const tool = MCP_TOOLS.find((t) => t.name === name) ?? MCP_TOOLS[0];
  if (!tool) return null;
  const request = buildRequest(tool, argument);

  const pick = (next: string) => {
    setName(next);
    setArgument(MCP_TOOLS.find((t) => t.name === next)?.argument?.example ?? "");
    call.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    call.mutate({ name: tool.name, argument });
  };

  return (
    <Frame file="mcp / tools-call" note="console">
      <form onSubmit={submit} className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select value={tool.name} onValueChange={pick}>
            <SelectTrigger aria-label="Tool" className={fieldClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MCP_TOOLS.map((t) => (
                <SelectItem key={t.name} value={t.name} className="font-mono text-sm">
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" className={actionClass} disabled={call.isPending}>
            <Busy pending={call.isPending} />
            Run tool
          </Button>
        </div>
        <p className="text-sm text-code-foreground">{tool.description}</p>
        {tool.argument ? (
          <Input
            aria-label={tool.argument.description}
            placeholder={tool.argument.description}
            value={argument}
            onChange={(e) => setArgument(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className={fieldClass}
          />
        ) : null}
      </form>
      <div>
        <p className="mb-1.5 font-mono text-[11px] text-code-muted">REQUEST</p>
        <pre className="overflow-x-auto border border-code-border p-3 font-mono text-xs leading-5" data-testid="mcp-request">
          {JSON.stringify(request, null, 2)}
        </pre>
      </div>
      {call.isError ? <Problem>{message(call.error)}</Problem> : null}
      {call.data ? (
        <div>
          <p className="mb-1.5 font-mono text-[11px] text-code-muted">
            RESPONSE {call.data.result.isError ? "· error" : "· ok"}
          </p>
          <pre
            className="max-h-80 overflow-auto border border-code-border p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-words"
            data-testid="mcp-response"
          >
            {call.data.result.content[0]?.text}
          </pre>
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        This console runs the tools in your browser. External AI agents can call the same tools at the /mcp endpoint — public, no login — once the site is published.
      </p>
    </Frame>
  );
}
