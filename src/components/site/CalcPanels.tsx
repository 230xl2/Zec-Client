import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { splitDuration } from "@/lib/countdown";
import { FEE_FIELDS, GRACE_ACTIONS, MARGINAL_FEE, estimateFee, type FeeShape } from "@/lib/zcash-fee";
import { BLOSSOM_HEIGHT, TARGET_SPACING_SECONDS, halvingSchedule, halvingStatus } from "@/lib/zcash-halving";
import { MINER_SHARE } from "@/lib/zcash-mining";
import { convert, normalizeAmount, zatoshiToUnit, zatoshiToZec, zecToZatoshi, type Unit } from "@/lib/zcash-units";
import {
  Copyable,
  Facts,
  Frame,
  Problem,
  Waiting,
  captionClass,
  fieldClass,
  headlineClass,
  int,
  message,
  noteClass,
  quietClass,
  statsQuery,
  usd,
  useNow,
} from "./panel-kit";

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
  { label: "Pay 10 people (Orchard)", value: shape(0, 0, 0, 0, 11) },
];

export function FeePanel() {
  const [text, setText] = useState<FeeText>(shape(1, 2, 0, 0, 0));
  const [amount, setAmount] = useState("");
  const { data: stats } = useQuery(statsQuery);
  const estimate = estimateFee({
    transparentInputs: Number(text.transparentInputs),
    transparentOutputs: Number(text.transparentOutputs),
    saplingSpends: Number(text.saplingSpends),
    saplingOutputs: Number(text.saplingOutputs),
    orchardActions: Number(text.orchardActions),
  });
  const price = stats?.priceUsd ?? 0;
  const amountText = normalizeAmount(amount);
  const sent = amountText ? zecToZatoshi(amountText) : null;
  const feeShare = sent !== null && sent > 0 ? (estimate.feeZatoshi / sent) * 100 : null;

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
        <label className="block min-w-0">
          <span className="mb-1.5 block font-mono text-[11px] text-code-muted">Amount being sent in ZEC (optional)</span>
          <Input
            inputMode="decimal"
            placeholder="0.5"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoComplete="off"
            className={fieldClass}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {FEE_PRESETS.map((preset) => (
          <button key={preset.label} type="button" className={quietClass} onClick={() => setText(preset.value)}>
            {preset.label}
          </button>
        ))}
      </div>
      {amountText && sent === null ? (
        <Problem>The amount is a number of ZEC with up to 8 decimal places.</Problem>
      ) : null}
      <div className="space-y-3 border-t border-code-border pt-4" data-testid="fee-result">
        <p className={headlineClass}>{zatoshiToZec(estimate.feeZatoshi)} ZEC</p>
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
            ...(sent !== null && feeShare !== null
              ? ([
                  ["Share of the amount", `${feeShare < 0.01 ? feeShare.toFixed(4) : feeShare.toFixed(2)}%`],
                  ["Amount plus fee", `${zatoshiToZec(sent + estimate.feeZatoshi)} ZEC`],
                ] satisfies [string, string][])
              : []),
          ]}
        />
      </div>
      <div>
        <p className={`${captionClass} mb-2`}>Common transactions compared</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[26rem] font-mono text-xs" data-testid="fee-compare">
            <thead className="text-left text-code-muted">
              <tr>
                <th className="pb-2 font-normal">Transaction</th>
                <th className="pb-2 text-right font-normal">Actions</th>
                <th className="pb-2 text-right font-normal">Fee in ZEC</th>
                <th className="pb-2 text-right font-normal">In dollars</th>
              </tr>
            </thead>
            <tbody>
              {FEE_PRESETS.map((preset) => {
                const row = estimateFee({
                  transparentInputs: Number(preset.value.transparentInputs),
                  transparentOutputs: Number(preset.value.transparentOutputs),
                  saplingSpends: Number(preset.value.saplingSpends),
                  saplingOutputs: Number(preset.value.saplingOutputs),
                  orchardActions: Number(preset.value.orchardActions),
                });
                return (
                  <tr key={preset.label} className="border-t border-code-border">
                    <td className="py-1.5">{preset.label}</td>
                    <td className="py-1.5 text-right tabular-nums">{row.logicalActions}</td>
                    <td className="py-1.5 text-right tabular-nums text-code-keyword">{zatoshiToZec(row.feeZatoshi)}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {price > 0 ? usd((row.feeZatoshi / 1e8) * price) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className={noteClass}>
        The ZIP 317 rule: {int.format(MARGINAL_FEE)} zatoshis per action, and never fewer than {GRACE_ACTIONS} actions.
        The fee depends on the transaction's shape, not on the amount sent. Transparent inputs and outputs are
        assumed to be the standard size. Wallets may pad shielded transactions with extra actions, which raises the fee.
      </p>
    </Frame>
  );
}

const UNITS: { value: Unit; label: string }[] = [
  { value: "zec", label: "ZEC" },
  { value: "zatoshi", label: "Zatoshis" },
  { value: "usd", label: "US dollars" },
];

const QUICK_AMOUNTS = ["0.01", "0.1", "1", "10", "100"];
const REFERENCE_ZEC = [0.01, 0.1, 1, 10, 100, 1000];
const REFERENCE_USD = [1, 10, 100, 1000, 10_000, 100_000];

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
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {QUICK_AMOUNTS.map((quick) => (
          <button key={quick} type="button" className={quietClass} onClick={() => setAmount(quick)}>
            {quick}
          </button>
        ))}
      </div>
      {isError && price === 0 ? <Problem>The live price could not be loaded, so dollar amounts are not shown.</Problem> : null}
      {result.valid ? (
        <div className="border-t border-code-border pt-4" data-testid="convert-result">
          <Facts
            rows={[
              ["ZEC", <Copyable key="zec" value={result.zec} />],
              ["mZEC (thousandths)", <Copyable key="m" value={zatoshiToUnit(result.zatoshi, 5)} />],
              ["µZEC (millionths)", <Copyable key="u" value={zatoshiToUnit(result.zatoshi, 2)} />],
              ["Zatoshis", <Copyable key="zat" value={String(result.zatoshi)}>{int.format(result.zatoshi)}</Copyable>],
              [
                "US dollars",
                result.usd === null ? "Live price not loaded" : <Copyable key="usd" value={result.usd.toFixed(2)}>{usd(result.usd)}</Copyable>,
              ],
            ]}
          />
        </div>
      ) : (
        <Problem>{result.reason}</Problem>
      )}
      {price > 0 ? (
        <div className="grid gap-6 border-t border-code-border pt-4 sm:grid-cols-2" data-testid="convert-reference">
          <div>
            <p className={`${captionClass} mb-2`}>ZEC in dollars</p>
            <Facts rows={REFERENCE_ZEC.map((zec) => [`${int.format(zec)} ZEC`, usd(zec * price)])} />
          </div>
          <div>
            <p className={`${captionClass} mb-2`}>Dollars in ZEC</p>
            <Facts
              rows={REFERENCE_USD.map((dollars) => {
                const row = convert(String(dollars), "usd", price);
                return [`$${int.format(dollars)}`, row.valid ? `${row.zec} ZEC` : "—"];
              })}
            />
          </div>
        </div>
      ) : null}
      <p className={noteClass}>
        One ZEC is 100,000,000 zatoshis, the smallest amount the network can move. Dollar amounts are rounded to
        the nearest zatoshi. The price is the live market price from the public Blockchair API
        {stats?.stale ? "; it could not be refreshed, so this is the last saved price" : ""}.
      </p>
    </Frame>
  );
}

const day = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

function duration(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  if (days >= 365) return `${(days / 365).toFixed(1)} years`;
  if (days >= 1) return `${int.format(days)} days`;
  return `${Math.max(1, Math.round(seconds / 3600))} hours`;
}

const two = (value: number) => String(value).padStart(2, "0");

/** Ticks down to the estimated halving time, once the page is running in the browser. */
function Countdown({ to }: { to: string }) {
  const now = useNow();
  if (now === null) return null;
  const parts = splitDuration((Date.parse(to) - now) / 1000);
  const cells: [string, string][] = [
    [int.format(parts.days), "Days"],
    [two(parts.hours), "Hours"],
    [two(parts.minutes), "Minutes"],
    [two(parts.seconds), "Seconds"],
  ];
  return (
    <div
      role="timer"
      aria-label={`About ${parts.days} days and ${parts.hours} hours until the next halving`}
      className="grid grid-cols-4 gap-px border border-code-border bg-code-border"
      data-testid="halving-countdown"
    >
      {cells.map(([value, label]) => (
        <div key={label} className="bg-code px-2 py-3 text-center">
          <p className="font-display text-3xl leading-none tabular-nums text-code-foreground sm:text-4xl">{value}</p>
          <p className={`${captionClass} mt-1.5`}>{label}</p>
        </div>
      ))}
    </div>
  );
}

const STATE_LABEL = { past: "Done", next: "Next", later: "Later" } as const;

export function HalvingPanel() {
  const { data: stats, isError, error } = useQuery(statsQuery);
  const ready = stats !== undefined && stats.height >= BLOSSOM_HEIGHT;
  const status = ready ? halvingStatus(stats.height, stats.fetchedAt) : null;
  const schedule = ready ? halvingSchedule(stats.height, stats.fetchedAt) : [];

  return (
    <Frame file="halving / countdown" note="mainnet">
      {isError && !status ? <Problem>{message(error, "The live block height could not be loaded.")}</Problem> : null}
      {!status && !isError ? <Waiting>Reading the live block height…</Waiting> : null}
      {status ? (
        <div className="space-y-4" data-testid="halving-result">
          <p className={headlineClass}>{int.format(status.blocksRemaining)} blocks to go</p>
          <Countdown to={status.estimatedTime} />
          <div>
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
            <p className={`${noteClass} mt-1.5`}>{(status.progress * 100).toFixed(1)}% of the way through this reward era</p>
          </div>
          <Facts
            rows={[
              ["Block height now", int.format(status.height)],
              ["Reward now", `${zatoshiToZec(status.subsidyZatoshi)} ZEC per block`],
              ["Of which miners get", `${zatoshiToZec(Math.round(status.subsidyZatoshi * MINER_SHARE))} ZEC (${MINER_SHARE * 100}%)`],
              ["Next halving at", `Block ${int.format(status.nextHalvingHeight)}`],
              ["Reward after", `${zatoshiToZec(status.nextSubsidyZatoshi)} ZEC per block`],
              ["Estimated date", `${day.format(new Date(status.estimatedTime))} (in about ${duration(status.secondsRemaining)})`],
              ["Halvings so far", String(status.halvingsSoFar)],
            ]}
          />
          <div>
            <p className={`${captionClass} mb-2`}>Halving schedule</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[26rem] font-mono text-xs" data-testid="halving-schedule">
                <thead className="text-left text-code-muted">
                  <tr>
                    <th className="pb-2 font-normal">#</th>
                    <th className="pb-2 font-normal">At block</th>
                    <th className="pb-2 font-normal">Reward from then</th>
                    <th className="pb-2 font-normal">When</th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map((event) => (
                    <tr
                      key={event.number}
                      className={`border-t border-code-border ${event.state === "next" ? "text-code-keyword" : ""}`}
                    >
                      <td className="py-1.5 tabular-nums">{event.number}</td>
                      <td className="py-1.5 tabular-nums">{int.format(event.height)}</td>
                      <td className="py-1.5 tabular-nums">{zatoshiToZec(event.subsidyZatoshi)} ZEC</td>
                      <td className="py-1.5">
                        {event.estimatedTime === null
                          ? STATE_LABEL[event.state]
                          : `${STATE_LABEL[event.state]} · about ${month.format(new Date(event.estimatedTime))}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
      <p className={noteClass}>
        Dates assume one block every {TARGET_SPACING_SECONDS} seconds, the network's target. Real block times
        vary, so treat them as estimates. The reward shown is the full block reward before it is split between
        miners and development funding; a network upgrade can change that split.
      </p>
    </Frame>
  );
}
