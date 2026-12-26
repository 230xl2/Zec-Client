import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MINER_SHARE, estimateMining } from "@/lib/zcash-mining";
import { MEMO_MAX_BYTES, buildPaymentUri } from "@/lib/zcash-payment";
import { formatHashrate } from "@/lib/zcash-stats";
import { supplyStatus } from "@/lib/zcash-supply";
import { BLOSSOM_HEIGHT } from "@/lib/zcash-halving";
import { zatoshiToZec } from "@/lib/zcash-units";
import { statsQuery, usd } from "./CalcPanels";
import { Facts, Frame, Problem, fieldClass, quietClass } from "./Toolbench";

const int = new Intl.NumberFormat("en-US");
const bigUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
const wholeZec = (zatoshi: number) => int.format(Math.round(zatoshi / 1e8));
const percent = (share: number, digits = 2) => `${(share * 100).toFixed(digits)}%`;
const failure = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export function SupplyPanel() {
  const { data: stats, isError, error } = useQuery(statsQuery);
  const status = stats && stats.height >= BLOSSOM_HEIGHT ? supplyStatus(stats.height) : null;

  return (
    <Frame file="supply / issued" note="mainnet">
      {isError && !status ? <Problem>{failure(error, "The live block height could not be loaded.")}</Problem> : null}
      {!status && !isError ? <p className="font-mono text-xs text-code-muted">Reading the live block height…</p> : null}
      {status ? (
        <div className="space-y-4" data-testid="supply-result">
          <p className="font-display text-3xl leading-none text-code-keyword">
            {wholeZec(status.issuedZatoshi)} ZEC issued
          </p>
          <div
            role="progressbar"
            aria-label="Share of the 21 million ZEC cap issued so far"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(status.issuedShare * 100)}
            className="h-2 border border-code-border"
          >
            <div className="h-full bg-code-keyword" style={{ width: percent(status.issuedShare) }} />
          </div>
          <Facts
            rows={[
              ["Block height now", int.format(status.height)],
              ["Share of the cap", `${percent(status.issuedShare)} of 21,000,000 ZEC`],
              ["Still to be issued", `${wholeZec(status.remainingZatoshi)} ZEC`],
              ["New ZEC per day", `About ${wholeZec(status.issuedPerDayZatoshi)} ZEC`],
              ["Yearly inflation", `About ${percent(status.yearlyInflation)}`],
              [
                "Value of all issued ZEC",
                stats && stats.priceUsd > 0
                  ? `About ${bigUsd.format((status.issuedZatoshi / 1e8) * stats.priceUsd)}`
                  : "Live price not loaded",
              ],
            ]}
          />
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        Counted from the block reward schedule at the live height, not read from an exchange. It includes reward
        that goes to development funding, some of which is held back and not yet spendable, so the amount in
        circulation is a little lower. Daily figures assume one block every 75 seconds.
      </p>
    </Frame>
  );
}

const HASH_UNITS = [
  { value: "1", label: "Sol/s" },
  { value: "1000", label: "kSol/s" },
  { value: "1000000", label: "MSol/s" },
] as const;

function wait(days: number): string {
  if (days >= 365) return `${(days / 365).toFixed(1)} years`;
  if (days >= 1) return `${days.toFixed(1)} days`;
  return `${(days * 24).toFixed(1)} hours`;
}

export function MiningPanel() {
  const [amount, setAmount] = useState("120");
  const [unit, setUnit] = useState<string>("1000");
  const { data: stats, isError, error } = useQuery(statsQuery);
  const hashrate = Number(amount) * Number(unit);

  let estimate = null;
  let problem: string | null = null;
  if (!(hashrate > 0)) problem = "Enter a hashrate above zero.";
  else if (stats) {
    try {
      estimate = estimateMining({
        hashrate,
        networkHashrate: stats.hashrate,
        height: stats.height,
        priceUsd: stats.priceUsd,
      });
    } catch (e) {
      problem = failure(e, "The estimate could not be computed.");
    }
  } else if (isError) problem = failure(error, "The live network figures could not be loaded.");

  return (
    <Frame file="mining / estimate" note={stats ? `network ${formatHashrate(stats.hashrate)}` : "network loading"}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Your hashrate"
          placeholder="Your hashrate"
          type="number"
          inputMode="decimal"
          min={0}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={fieldClass}
        />
        <Select value={unit} onValueChange={setUnit}>
          <SelectTrigger aria-label="Hashrate unit" className={`${fieldClass} sm:w-48`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HASH_UNITS.map((u) => (
              <SelectItem key={u.value} value={u.value} className="font-mono text-sm">
                {u.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {problem ? <Problem>{problem}</Problem> : null}
      {!estimate && !problem ? <p className="font-mono text-xs text-code-muted">Reading the live network figures…</p> : null}
      {estimate ? (
        <div className="space-y-3 border-t border-code-border pt-4" data-testid="mining-result">
          <p className="font-display text-3xl leading-none text-code-keyword">
            {zatoshiToZec(estimate.zatoshiPerDay)} ZEC per day
          </p>
          <Facts
            rows={[
              ["In dollars", estimate.usdPerDay === null ? "Live price not loaded" : `About ${usd(estimate.usdPerDay)} per day`],
              ["Per month", `About ${zatoshiToZec(estimate.zatoshiPerDay * 30)} ZEC`],
              ["Share of the network", percent(estimate.networkShare, estimate.networkShare < 0.0001 ? 6 : 4)],
              ["Mining alone", `One block about every ${wait(estimate.daysPerBlock)}`],
            ]}
          />
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        An average, not a promise: real results vary with luck and with the network hashrate. Miners receive{" "}
        {MINER_SHARE * 100}% of each block reward; the rest goes to development funding, and a network upgrade can
        change that split. Transaction fees, pool fees and electricity are not included.
      </p>
    </Frame>
  );
}

const PAY_EXAMPLE = {
  address: "zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz23",
  amount: "0.25",
  memo: "Invoice 1042",
  message: "Thank you",
};

export function PayPanel() {
  const [form, setForm] = useState({ address: "", amount: "", memo: "", message: "" });
  const [copied, setCopied] = useState<"idle" | "copied" | "error">("idle");
  const build = useMutation({ mutationFn: buildPaymentUri, onMutate: () => setCopied("idle") });
  const request = build.data;
  const memoBytes = new TextEncoder().encode(form.memo).length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    build.mutate(form);
  };

  const copy = async (uri: string) => {
    try {
      await navigator.clipboard.writeText(uri);
      setCopied("copied");
    } catch {
      setCopied("error");
    }
  };

  const field = (key: keyof typeof form, label: string, placeholder: string) => (
    <label className="block min-w-0">
      <span className="mb-1.5 block font-mono text-[11px] text-code-muted">{label}</span>
      <Input
        placeholder={placeholder}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        autoComplete="off"
        spellCheck={false}
        className={fieldClass}
      />
    </label>
  );

  return (
    <Frame file="pay / request-link" note="runs offline">
      <form onSubmit={submit} className="space-y-3">
        {field("address", "Receiving address", "Paste a Zcash address (t1…, zs1…, u1…)")}
        <div className="grid gap-3 sm:grid-cols-2">
          {field("amount", "Amount in ZEC (optional)", "0.25")}
          {field("message", "Note to the payer (optional)", "Thank you")}
        </div>
        {field("memo", `Memo (optional, shielded addresses only) · ${memoBytes} of ${MEMO_MAX_BYTES} bytes`, "Invoice 1042")}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" className="label-caps h-10 shrink-0 px-4 text-[15px]">
            Build payment link
          </Button>
          <button
            type="button"
            className={quietClass}
            onClick={() => {
              setForm(PAY_EXAMPLE);
              build.mutate(PAY_EXAMPLE);
            }}
          >
            Fill in an example
          </button>
        </div>
      </form>
      {build.isError ? <Problem>{failure(build.error, "The link could not be built.")}</Problem> : null}
      {request && !request.valid ? <Problem>{request.reason}</Problem> : null}
      {request?.valid ? (
        <div className="space-y-3 border-t border-code-border pt-4">
          <p className="font-mono text-[11px] text-code-muted">PAYMENT LINK</p>
          <pre
            className="border border-code-border p-3 font-mono text-xs leading-5 break-all whitespace-pre-wrap text-code-keyword"
            data-testid="pay-result"
          >
            {request.uri}
          </pre>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" className={`${quietClass} inline-flex items-center gap-1.5`} onClick={() => copy(request.uri)}>
              {copied === "copied" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              Copy link
            </button>
            <a href={request.uri} className={quietClass}>
              Open in a wallet on this device
            </a>
            <span role="status" className="font-mono text-xs text-code-muted">
              {copied === "copied" ? "Link copied." : copied === "error" ? "Couldn't copy. Select the link and copy it manually." : ""}
            </span>
          </div>
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        Built in your browser in the ZIP 321 format; nothing is sent anywhere. The link only asks for a payment:
        the payer still reviews and sends it from their own wallet. The example address is made up for this page.
      </p>
    </Frame>
  );
}
