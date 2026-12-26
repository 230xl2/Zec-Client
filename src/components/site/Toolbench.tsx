import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { inspectAddress } from "@/lib/zcash-address";
import {
  OUTPUT_SAMPLE,
  TRANSACTION_SAMPLE,
  checkHeaders,
  fetchRecentHeaders,
  formatZec,
  hashMeetsTarget,
  headerGaps,
  lookup,
  randomHeight,
  type BlockHeader,
} from "@/lib/zcash-chain";
import { MCP_TOOLS, buildRequest, callTool } from "@/lib/mcp-tools";
import { MCP_ENDPOINT } from "@/lib/site-links";
import { TARGET_SPACING_SECONDS } from "@/lib/zcash-halving";
import {
  Busy,
  CopyButton,
  Copyable,
  Facts,
  Frame,
  Problem,
  Verdict,
  Waiting,
  actionClass,
  captionClass,
  fieldClass,
  headlineClass,
  int,
  message,
  noteClass,
  quietClass,
  shortHash,
  statsQuery,
} from "./panel-kit";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const HEADER_COUNTS = ["8", "12", "20"] as const;

/** Bars for the time between blocks, oldest on the left, against the network's target. */
function GapChart({ headers, gaps }: { headers: BlockHeader[]; gaps: (number | null)[] }) {
  const bars = headers
    .map((h, i) => ({ height: h.height, gap: gaps[i] ?? null }))
    .filter((bar): bar is { height: number; gap: number } => bar.gap !== null)
    .reverse();
  if (bars.length < 2) return null;
  const top = Math.max(TARGET_SPACING_SECONDS * 2, ...bars.map((bar) => bar.gap));
  const slow = bars.filter((bar) => bar.gap > TARGET_SPACING_SECONDS).length;
  return (
    <div data-testid="client-chart">
      <p className={`${captionClass} mb-2`}>Time between blocks</p>
      <div
        role="img"
        aria-label={`${bars.length} block gaps, ${slow} of them longer than the ${TARGET_SPACING_SECONDS} second target`}
        className="relative flex h-24 items-end gap-1 border-b border-code-border"
      >
        <span
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-code-muted"
          style={{ bottom: `${(TARGET_SPACING_SECONDS / top) * 100}%` }}
        />
        {bars.map((bar) => (
          <span
            key={bar.height}
            title={`Block ${int.format(bar.height)}: ${bar.gap}s`}
            className={`min-w-0 flex-1 ${bar.gap > TARGET_SPACING_SECONDS ? "bg-code-type" : "bg-code-keyword"}`}
            style={{ height: `${Math.max(2, (bar.gap / top) * 100)}%` }}
          />
        ))}
      </div>
      <p className={`${noteClass} mt-1.5`}>
        Oldest on the left. The dashed line is the {TARGET_SPACING_SECONDS}s target; {slow} of {bars.length} blocks
        took longer.
      </p>
    </div>
  );
}

export function ClientPanel() {
  const [count, setCount] = useState<string>("8");
  const sync = useMutation({ mutationFn: (size: number) => fetchRecentHeaders(size) });
  const headers = sync.data;
  const checks = headers ? checkHeaders(headers) : null;
  const gaps = headers ? headerGaps(headers) : [];
  const known = gaps.filter((gap): gap is number => gap !== null);
  const newest = headers?.[0];

  return (
    <Frame file="client / header-sync" note="mainnet">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={count} onValueChange={setCount}>
          <SelectTrigger aria-label="How many headers" className={`${fieldClass} sm:w-44`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HEADER_COUNTS.map((value) => (
              <SelectItem key={value} value={value} className="font-mono text-sm">
                Newest {value} headers
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button className={actionClass} onClick={() => sync.mutate(Number(count))} disabled={sync.isPending}>
          <Busy pending={sync.isPending} />
          {headers ? "Sync again" : "Sync latest headers"}
        </Button>
      </div>
      {sync.isError ? <Problem>{message(sync.error)}</Problem> : null}
      {headers && checks ? (
        <div className="space-y-4" data-testid="client-result">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] font-mono text-xs">
              <thead className="text-left text-code-muted">
                <tr>
                  <th className="pb-2 font-normal">Height</th>
                  <th className="pb-2 font-normal">Hash</th>
                  <th className="pb-2 font-normal">Time (UTC)</th>
                  <th className="pb-2 text-right font-normal">Gap</th>
                  <th className="pb-2 text-right font-normal">Txs</th>
                  <th className="pb-2 text-right font-normal">Bytes</th>
                  <th className="pb-2 text-right font-normal">Target</th>
                </tr>
              </thead>
              <tbody>
                {headers.map((h, i) => {
                  const gap = gaps[i] ?? null;
                  const under = hashMeetsTarget(h.hash, h.bits);
                  return (
                    <tr key={h.hash} className="border-t border-code-border">
                      <td className="py-1.5 tabular-nums">
                        <Link
                          to="/scan"
                          search={{ q: h.height }}
                          className="text-code-keyword underline underline-offset-4"
                          aria-label={`Open block ${int.format(h.height)} in Zec Scan`}
                        >
                          {int.format(h.height)}
                        </Link>
                      </td>
                      <td className="py-1.5">{shortHash(h.hash)}</td>
                      <td className="py-1.5 tabular-nums">{h.time.slice(11)}</td>
                      <td className="py-1.5 text-right tabular-nums">{gap === null ? "—" : `${gap}s`}</td>
                      <td className="py-1.5 text-right tabular-nums">{h.transactions}</td>
                      <td className="py-1.5 text-right tabular-nums">{int.format(h.size)}</td>
                      <td className="py-1.5">
                        <span className="flex justify-end">
                          {under ? (
                            <Check className="size-4 text-live" aria-label="Hash is under the target" />
                          ) : (
                            <X className="size-4 text-destructive" aria-label="Hash is above the target" />
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <GapChart headers={headers} gaps={gaps} />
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
          <Facts
            rows={[
              ["Headers checked", String(headers.length)],
              [
                "Average gap",
                checks.averageSpacing === null
                  ? "—"
                  : `${checks.averageSpacing}s (the network aims for ${TARGET_SPACING_SECONDS}s)`,
              ],
              [
                "Fastest / slowest",
                known.length > 0 ? `${Math.min(...known)}s / ${Math.max(...known)}s` : "—",
              ],
              ["Difficulty", newest && newest.difficulty > 0 ? compact.format(newest.difficulty) : "—"],
            ]}
          />
        </div>
      ) : (
        <p className={noteClass}>Nothing synced yet. Pick how many headers to pull and press the button.</p>
      )}
      <p className={noteClass}>
        Headers come from the public Blockchair API. The gap is the time since the block before. Pick a height
        to open that block in Zec Scan. The Equihash solution itself is not re-verified here yet.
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

  const clear = () => {
    setAddress("");
    check.reset();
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
          autoCapitalize="off"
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
        {address || report ? (
          <button type="button" className={quietClass} onClick={clear}>
            Clear
          </button>
        ) : null}
      </div>
      {check.isError ? <Problem>{message(check.error)}</Problem> : null}
      {report && !report.valid ? <Problem>Not a valid Zcash address. {report.reason}</Problem> : null}
      {report?.valid ? (
        <div className="space-y-4 border-t border-code-border pt-4" data-testid="shield-result">
          <p className={headlineClass}>{report.title}</p>
          <ul className="space-y-1.5 font-mono text-xs">
            <Verdict ok>Checksum is valid</Verdict>
            <Verdict ok>{PRIVACY_LABEL[report.privacy]}</Verdict>
            <Verdict ok>Network: {report.network}</Verdict>
          </ul>
          <p className="text-sm leading-relaxed text-code-foreground">{report.summary}</p>
          <Facts
            rows={[
              ["Encoding", report.encoding],
              ["Length", `${report.length} characters`],
              [
                "Memo",
                report.memo
                  ? report.privacy === "unified"
                    ? "Can carry an encrypted memo when paid to a shielded receiver"
                    : "Payments can carry an encrypted memo"
                  : "Cannot carry a memo",
              ],
              [
                "Seen by the public",
                report.privacy === "transparent"
                  ? "Sender, receiver and amount"
                  : report.privacy === "shielded"
                    ? "Nothing about the payment itself"
                    : "Depends on the receiver the paying wallet picks",
              ],
            ]}
          />
          {report.kind !== "sprout" ? (
            <Link to="/pay" className={quietClass}>
              Build a payment link for an address like this in Zec Pay
            </Link>
          ) : null}
        </div>
      ) : null}
      <p className={noteClass}>
        Decoded in your browser. The address is not sent anywhere. A valid checksum shows the address was typed
        correctly, not who owns it. Example addresses are made up for this page.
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

/** Explains a miss: a height past the tip, a block too new for the data source, or simply no match. */
function Missing({ query, tip, onSearch }: { query: string; tip: number | undefined; onSearch: (query: string) => void }) {
  const height = /^\d+$/.test(query) ? Number(query) : null;
  if (height === null || tip === undefined || height < tip - 3) {
    return <Problem>Nothing on Zcash mainnet matches {query.length > 20 ? shortHash(query) : query}.</Problem>;
  }
  return (
    <Problem>
      {height > tip
        ? `Block ${int.format(height)} has not been mined yet. The newest block is ${int.format(tip)}.`
        : `Block ${int.format(height)} was just mined and its details are not available yet. Try again in a minute.`}{" "}
      <button type="button" className={quietClass} onClick={() => onSearch(String(Math.min(height, tip) - 1))}>
        Open block {int.format(Math.min(height, tip) - 1)}
      </button>
    </Problem>
  );
}

const zec = (zatoshi: number) => `${formatZec(zatoshi)} ZEC`;

/** `query` is the lookup shown, kept in the page address so a result can be shared; `onSearch` changes it. */
export function ScanPanel({ query, onSearch }: { query: string; onSearch: (query: string) => void }) {
  const [text, setText] = useState(query);
  const client = useQueryClient();
  const { data: stats } = useQuery(statsQuery);
  const search = useQuery({
    queryKey: ["scan", query],
    queryFn: () => lookup(query),
    enabled: query !== "",
    // A miss is checked again on the next visit: a new block takes a moment to reach the data source.
    staleTime: (state) => (state.state.data?.kind === "not-found" ? 0 : 5 * 60_000),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const result = query === "" ? undefined : search.data;

  useEffect(() => setText(query), [query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === query && query !== "") void search.refetch();
    else onSearch(text);
  };

  const latest = useMutation({
    mutationFn: () => client.fetchQuery(statsQuery),
    onSuccess: (fresh) => onSearch(String(fresh.height)),
  });

  const random = useMutation({
    mutationFn: () => client.fetchQuery(statsQuery),
    onSuccess: (fresh) => onSearch(String(randomHeight(fresh.height))),
  });

  const confirmations = (height: number): string => {
    if (height <= 0) return "None yet";
    if (!stats || stats.height < height) return "—";
    return int.format(stats.height - height + 1);
  };

  const jump = (target: string, label: string) => (
    <button type="button" className={`${quietClass} text-left break-all`} onClick={() => onSearch(target)}>
      {label}
    </button>
  );

  return (
    <Frame file="scan / lookup" note="mainnet">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Block height, block ID or transaction ID"
          placeholder="Block height or transaction ID"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className={fieldClass}
        />
        <Button type="submit" className={actionClass} disabled={search.isFetching}>
          <Busy pending={search.isFetching} />
          Look up
        </Button>
      </form>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <button type="button" className={quietClass} onClick={() => latest.mutate()} disabled={latest.isPending}>
          Use the latest block
        </button>
        <button type="button" className={quietClass} onClick={() => onSearch("1")}>
          First block
        </button>
        <button type="button" className={quietClass} onClick={() => random.mutate()} disabled={random.isPending}>
          Random block
        </button>
        {query ? (
          <button type="button" className={quietClass} onClick={() => onSearch("")}>
            Clear
          </button>
        ) : null}
      </div>
      {latest.isError ? <Problem>{message(latest.error)}</Problem> : null}
      {random.isError ? <Problem>{message(random.error)}</Problem> : null}
      {search.isError ? <Problem>{message(search.error)}</Problem> : null}
      {query !== "" && search.isPending ? <Waiting>Looking it up on mainnet…</Waiting> : null}
      {result?.kind === "invalid" ? <Problem>{result.reason}</Problem> : null}
      {result?.kind === "not-found" ? <Missing query={result.query} tip={stats?.height} onSearch={onSearch} /> : null}
      {result?.kind === "block" ? (
        <div className="space-y-4 border-t border-code-border pt-4" data-testid="scan-result">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className={headlineClass}>Block {int.format(result.height)}</p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-code-border bg-transparent font-mono text-xs"
                onClick={() => onSearch(String(result.height - 1))}
                disabled={result.height <= 0}
              >
                <ArrowLeft /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-code-border bg-transparent font-mono text-xs"
                onClick={() => onSearch(String(result.height + 1))}
                disabled={stats !== undefined && result.height >= stats.height}
              >
                Next <ArrowRight />
              </Button>
            </div>
          </div>
          <Facts
            rows={[
              ["Hash", <Copyable key="h" value={result.hash} />],
              ["Mined", `${result.time} UTC`],
              ["Confirmations", confirmations(result.height)],
              ["Transactions", int.format(result.transactions)],
              ["Size", `${int.format(result.size)} bytes`],
              ["Difficulty", result.difficulty > 0 ? compact.format(result.difficulty) : "—"],
              ["Miner", result.miner],
              ["New coins paid out", zec(result.generation)],
              ["Fees collected", zec(result.feeTotal)],
              ["Sent to public outputs", zec(result.outputTotal)],
              ["Shielded flow", <Delta key="d" zatoshi={result.shieldedDelta} />],
              ["Proof of work", result.underTarget ? "Hash is under the difficulty target" : "Hash is above the target"],
              ["Merkle root", <span key="m" className="break-all">{result.merkleRoot || "—"}</span>],
            ]}
          />
          {result.transactionIds.length > 0 ? (
            <div>
              <p className={`${captionClass} mb-2`}>
                Transactions
                {result.transactions > result.transactionIds.length
                  ? ` · first ${result.transactionIds.length} of ${int.format(result.transactions)}`
                  : ""}
              </p>
              <ol className="space-y-1.5">
                {result.transactionIds.map((id, index) => (
                  <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 font-mono text-xs">
                    <span className="text-code-muted tabular-nums">{index + 1}</span>
                    {jump(id, id)}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      ) : null}
      {result?.kind === "transaction" ? (
        <div className="space-y-4 border-t border-code-border pt-4" data-testid="scan-result">
          <p className={headlineClass}>{result.isCoinbase ? "Block reward transaction" : "Transaction"}</p>
          <Facts
            rows={[
              ["ID", <Copyable key="h" value={result.hash} />],
              [
                "Block",
                result.height > 0
                  ? jump(String(result.height), int.format(result.height))
                  : "Waiting in the mempool",
              ],
              ["Confirmations", confirmations(result.height)],
              ["Time", `${result.time} UTC`],
              ["Size", `${int.format(result.size)} bytes · version ${result.version}`],
              [
                "Public inputs",
                `${int.format(result.transparentInputs)}${result.transparentInputs > 0 ? ` · ${zec(result.inputTotal)}` : ""}`,
              ],
              [
                "Public outputs",
                `${int.format(result.transparentOutputs)}${result.transparentOutputs > 0 ? ` · ${zec(result.outputTotal)}` : ""}`,
              ],
              ["Sapling parts", `${result.saplingSpends} spends · ${result.saplingOutputs} outputs`],
              ["Fee", result.isCoinbase ? "None: this transaction creates the block reward" : zec(result.fee)],
              ["Shielded flow", <Delta key="d" zatoshi={result.shieldedDelta} />],
              ["Expires", result.expiryHeight > 0 ? `After block ${int.format(result.expiryHeight)}` : "Never"],
            ]}
          />
          {result.outputs.length > 0 ? (
            <div>
              <p className={`${captionClass} mb-2`}>
                Public outputs
                {result.transparentOutputs > result.outputs.length
                  ? ` · first ${result.outputs.length} of ${int.format(result.transparentOutputs)}`
                  : ""}
              </p>
              <ul className="space-y-1.5">
                {result.outputs.map((output, index) => (
                  <li
                    key={`${index}-${output.recipient}`}
                    className="grid gap-x-4 font-mono text-xs sm:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <span className="min-w-0 break-all">{output.recipient || "Unreadable script"}</span>
                    <span className="text-code-keyword tabular-nums">{zec(output.zatoshi)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
      <p className={noteClass}>
        Looked up on the public Blockchair API. Shielded senders, receivers and amounts stay hidden; only the
        net amount entering or leaving the shielded pools is public. Lists show at most {TRANSACTION_SAMPLE}{" "}
        transactions and {OUTPUT_SAMPLE} outputs. The page address updates with each lookup, so you can share it.
      </p>
    </Frame>
  );
}

const AGENT_CONFIG = JSON.stringify({ mcpServers: { "zec-client": { url: MCP_ENDPOINT } } }, null, 2);

export function McpPanel() {
  const [name, setName] = useState(MCP_TOOLS[0]?.name ?? "");
  const [argument, setArgument] = useState("");
  const call = useMutation({
    mutationFn: async (input: { name: string; argument: string }) => {
      const tool = MCP_TOOLS.find((t) => t.name === input.name);
      if (!tool) throw new Error("Pick a tool first.");
      const started = performance.now();
      const response = await callTool(tool, input.argument);
      return { response, milliseconds: Math.round(performance.now() - started) };
    },
  });
  const tool = MCP_TOOLS.find((t) => t.name === name) ?? MCP_TOOLS[0];
  if (!tool) return null;
  const request = JSON.stringify(buildRequest(tool, argument), null, 2);
  const output = call.data?.response.result;
  const outputText = output?.content[0]?.text ?? "";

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
    <Frame file="mcp / tools-call" note={`${MCP_TOOLS.length} tools`}>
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
            autoCapitalize="off"
            spellCheck={false}
            className={fieldClass}
          />
        ) : (
          <p className={noteClass}>This tool takes no input.</p>
        )}
      </form>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <p className={captionClass}>Request</p>
          <CopyButton value={request} label="Copy request" />
        </div>
        <pre className="overflow-x-auto border border-code-border p-3 font-mono text-xs leading-5" data-testid="mcp-request">
          {request}
        </pre>
      </div>
      {call.isError ? <Problem>{message(call.error)}</Problem> : null}
      {output && call.data ? (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <p className={captionClass}>
              Response · {output.isError ? "error" : "ok"} · {int.format(call.data.milliseconds)} ms
            </p>
            <CopyButton value={outputText} label="Copy response" />
          </div>
          <pre
            className="max-h-80 overflow-auto border border-code-border p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-words"
            data-testid="mcp-response"
          >
            {outputText}
          </pre>
        </div>
      ) : null}
      <div className="space-y-3 border-t border-code-border pt-4" data-testid="mcp-connect">
        <p className={captionClass}>Connect an AI agent</p>
        <Facts
          rows={[
            ["Endpoint", <Copyable key="e" value={MCP_ENDPOINT} />],
            ["Access", "Public, no login. Read-only tools over public Zcash data."],
            ["Transport", "Streamable HTTP"],
          ]}
        />
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <p className={noteClass}>Many MCP clients accept a settings entry like this one:</p>
          <CopyButton value={AGENT_CONFIG} label="Copy settings" />
        </div>
        <pre className="overflow-x-auto border border-code-border p-3 font-mono text-xs leading-5">{AGENT_CONFIG}</pre>
      </div>
      <p className={noteClass}>
        This console runs the tools in your browser. Agents reach the same tools at the endpoint above. The exact
        settings format differs between agent apps, so check your app's own instructions.
      </p>
    </Frame>
  );
}
