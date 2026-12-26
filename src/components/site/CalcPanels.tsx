import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FEE_FIELDS, GRACE_ACTIONS, MARGINAL_FEE, estimateFee, type FeeShape } from "@/lib/zcash-fee";
import { TARGET_SPACING_SECONDS, halvingStatus } from "@/lib/zcash-halving";
import { fetchZcashStats } from "@/lib/zcash-stats";
import { convert, zatoshiToZec, type Unit } from "@/lib/zcash-units";
import { Facts, Frame, Problem, fieldClass, quietClass } from "./Toolbench";

const int = new Intl.NumberFormat("en-US");
export const usd = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 4 : 2 })}`;

export const statsQuery = { queryKey: ["zcash-stats"], queryFn: fetchZcashStats, staleTime: 45_000, retry: 1 } as const;

type FeeText = Record<keyof FeeShape, string>;

const shape = (tIn: number, tOut: number, sSpend: number, sOut: number, orchard: number): FeeText => ({
  transparentInputs: String(tIn),
  transparentOutputs: String(tOut),
  saplingSpends: String(sSpend),
  saplingOutputs: String(sOut),
  orchardActions: String(orchard),
});

const FEE_PRESETS = [
  { label: "Transparent payment", value: shape(1, 2, 0, 0, 0) },
  { label: "Shielded payment (Orchard)", value: shape(0, 0, 0, 0, 2) },
  { label: "Shield transparent funds", value: shape(3, 0, 0, 0, 2) },
];

export function FeePanel() {
  const [text, setText] = useState<FeeText>(shape(1, 2, 0, 0, 0));
  const { data: stats } = useQuery(statsQuery);
  const estimate = estimateFee({
    transparentInputs: Number(text.transparentInputs),
    transparentOutputs: Number(text.transparentOutputs),
    saplingSpends: Number(text.saplingSpends),
    saplingOutputs: Number(text.saplingOutputs),
    orchardActions: Number(text.orchardActions),
  });
  const price = stats?.priceUsd ?? 0;

  return (
    <Frame file="fee / estimate" note="ZIP 317">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEE_FIELDS.map((field) => (
          <label key={field.key} className="block min-w-0">
            <span className="mb-1.5 block font-mono text-[11px] text-code-muted">{field.label}</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={text[field.key]}
              onChange={(e) => setText({ ...text, [field.key]: e.target.value })}
              className={fieldClass}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {FEE_PRESETS.map((preset) => (
          <button key={preset.label} type="button" className={quietClass} onClick={() => setText(preset.value)}>
            {preset.label}
          </button>
        ))}
      </div>
      <div className="space-y-3 border-t border-code-border pt-4" data-testid="fee-result">
        <p className="font-display text-3xl leading-none text-code-keyword">
          {zatoshiToZec(estimate.feeZatoshi)} ZEC
        </p>
        <Facts
          rows={[
            ["Fee in zatoshis", int.format(estimate.feeZatoshi)],
            ["In dollars", price > 0 ? `About ${usd((estimate.feeZatoshi / 1e8) * price)}` : "Live price not loaded"],
            [
              "Actions",
              `${estimate.transparentActions} transparent + ${estimate.saplingActions} Sapling + ${estimate.orchardActions} Orchard = ${estimate.logicalActions}`,
            ],
            [
              "Paid for",
              estimate.logicalActions < GRACE_ACTIONS
                ? `${estimate.paidActions} actions (the minimum)`
                : `${int.format(estimate.paidActions)} actions`,
            ],
          ]}
        />
      </div>
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        The ZIP 317 rule: {int.format(MARGINAL_FEE)} zatoshis per action, and never fewer than {GRACE_ACTIONS} actions.
        Transparent inputs and outputs are assumed to be the standard size. Wallets may pad shielded transactions
        with extra actions, which raises the fee.
      </p>
    </Frame>
  );
}

const UNITS: { value: Unit; label: string }[] = [
  { value: "zec", label: "ZEC" },
  { value: "zatoshi", label: "Zatoshis" },
  { value: "usd", label: "US dollars" },
];

export function ConvertPanel() {
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState<Unit>("zec");
  const { data: stats, isError } = useQuery(statsQuery);
  const price = stats?.priceUsd ?? 0;
  const result = convert(amount, unit, price);

  return (
    <Frame file="convert / units" note={price > 0 ? `1 ZEC = ${usd(price)}` : "price loading"}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Amount"
          placeholder="Amount"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoComplete="off"
          className={fieldClass}
        />
        <Select value={unit} onValueChange={(next) => setUnit(next as Unit)}>
          <SelectTrigger aria-label="Unit" className={`${fieldClass} sm:w-48`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {UNITS.map((u) => (
              <SelectItem key={u.value} value={u.value} className="font-mono text-sm">
                {u.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isError && price === 0 ? <Problem>The live price could not be loaded, so dollar amounts are not shown.</Problem> : null}
      {result.valid ? (
        <div className="border-t border-code-border pt-4" data-testid="convert-result">
          <Facts
            rows={[
              ["ZEC", result.zec],
              ["Zatoshis", int.format(result.zatoshi)],
              ["US dollars", result.usd === null ? "Live price not loaded" : usd(result.usd)],
            ]}
          />
        </div>
      ) : (
        <Problem>{result.reason}</Problem>
      )}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        One ZEC is 100,000,000 zatoshis. The dollar price is the live market price from the public Blockchair API.
      </p>
    </Frame>
  );
}

const day = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

function duration(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  if (days >= 365) return `${(days / 365).toFixed(1)} years`;
  if (days >= 1) return `${int.format(days)} days`;
  return `${Math.max(1, Math.round(seconds / 3600))} hours`;
}

export function HalvingPanel() {
  const { data: stats, isError, error } = useQuery(statsQuery);
  const status = stats && stats.height > 0 ? halvingStatus(stats.height, stats.fetchedAt) : null;

  return (
    <Frame file="halving / countdown" note="mainnet">
      {isError && !status ? (
        <Problem>{error instanceof Error ? error.message : "The live block height could not be loaded."}</Problem>
      ) : null}
      {!status && !isError ? <p className="font-mono text-xs text-code-muted">Reading the live block height…</p> : null}
      {status ? (
        <div className="space-y-4" data-testid="halving-result">
          <p className="font-display text-3xl leading-none text-code-keyword">
            {int.format(status.blocksRemaining)} blocks to go
          </p>
          <div
            role="progressbar"
            aria-label="Progress through the current reward era"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(status.progress * 100)}
            className="h-2 border border-code-border"
          >
            <div className="h-full bg-code-keyword" style={{ width: `${status.progress * 100}%` }} />
          </div>
          <Facts
            rows={[
              ["Block height now", int.format(status.height)],
              ["Reward now", `${zatoshiToZec(status.subsidyZatoshi)} ZEC per block`],
              ["Next halving at", `Block ${int.format(status.nextHalvingHeight)}`],
              ["Reward after", `${zatoshiToZec(status.nextSubsidyZatoshi)} ZEC per block`],
              ["Estimated date", `${day.format(new Date(status.estimatedTime))} (in about ${duration(status.secondsRemaining)})`],
              ["Halvings so far", String(status.halvingsSoFar)],
            ]}
          />
        </div>
      ) : null}
      <p className="font-mono text-[11px] leading-relaxed text-code-muted">
        The date assumes one block every {TARGET_SPACING_SECONDS} seconds, the network's target. Real block times
        vary, so treat it as an estimate. The reward shown is the full block reward before it is split between
        miners and development funding.
      </p>
    </Frame>
  );
}
