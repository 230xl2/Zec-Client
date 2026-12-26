import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { qrMatrix, qrPath } from "@/lib/qr";
import { MINER_SHARE, estimateMining, miningProfit } from "@/lib/zcash-mining";
import { MEMO_MAX_BYTES, buildPaymentUri } from "@/lib/zcash-payment";
import { formatHashrate } from "@/lib/zcash-stats";
import { supplyStatus } from "@/lib/zcash-supply";
import { BLOSSOM_HEIGHT } from "@/lib/zcash-halving";
import { zatoshiToZec } from "@/lib/zcash-units";
import {
  CopyButton,
  Facts,
  Frame,
  Problem,
  Waiting,
  actionClass,
  captionClass,
  fieldClass,
  headlineClass,
  int,
  message,
  noteClass,
  quietClass,
  statsQuery,
  usd,
} from "./panel-kit";

const bigUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
const wholeZec = (zatoshi: number) => int.format(Math.round(zatoshi / 1e8));
const percent = (share: number, digits = 2) => `${(share * 100).toFixed(digits)}%`;
const MAX_SUPPLY_HEIGHT = 100_000_000;

const labelClass = "mb-1.5 block font-mono text-[11px] text-code-muted";

export function SupplyPanel() {
  const [heightText, setHeightText] = useState("");
  const { data: stats, isError, error } = useQuery(statsQuery);
  const typed = heightText.trim().replace(/,/g, "");
  const custom = typed === "" ? null : /^\d{1,9}$/.test(typed) ? Number(typed) : Number.NaN;
  const customProblem =
    custom === null
      ? null
      : Number.isNaN(custom)
        ? "A block height is a whole number."
        : custom < BLOSSOM_HEIGHT
          ? `Enter a height of ${int.format(BLOSSOM_HEIGHT)} or later. Earlier blocks used a different schedule this tool does not count block by block.`
          : custom > MAX_SUPPLY_HEIGHT
            ? `Enter a height of ${int.format(MAX_SUPPLY_HEIGHT)} or lower.`
            : null;
  const height = custom !== null && !customProblem ? custom : stats && stats.height >= BLOSSOM_HEIGHT ? stats.height : null;
  const status = customProblem || height === null ? null : supplyStatus(height);
  const live = custom === null;

  return (
    <Frame file="supply / issued" note="mainnet">
      <label className="block min-w-0 sm:max-w-sm">
        <span className={labelClass}>Block height (leave empty for the live height)</span>
        <Input
          aria-label="Block height"
          inputMode="numeric"
          placeholder={stats ? int.format(stats.height) : "Live height"}
          value={heightText}
          onChange={(e) => setHeightText(e.target.value)}
          autoComplete="off"
          className={fieldClass}
        />
      </label>
      {customProblem ? <Problem>{customProblem}</Problem> : null}
      {live && isError && !status ? <Problem>{message(error, "The live block height could not be loaded.")}</Problem> : null}
      {live && !status && !isError ? <Waiting>Reading the live block height…</Waiting> : null}
      {status ? (
        <div className="space-y-4" data-testid="supply-result">
          <p className={headlineClass}>{wholeZec(status.issuedZatoshi)} ZEC issued</p>
          <div>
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
            <p className={`${noteClass} mt-1.5`}>{percent(status.issuedShare)} of 21,000,000 ZEC</p>
          </div>
          <Facts
            rows={[
              [live ? "Block height now" : "At block height", int.format(status.height)],
              ["Still to be issued", `${wholeZec(status.remainingZatoshi)} ZEC`],
              ["Block reward", `${zatoshiToZec(status.subsidyZatoshi)} ZEC`],
              ["New ZEC per day", `About ${wholeZec(status.issuedPerDayZatoshi)} ZEC`],
              ["New ZEC per year", `About ${wholeZec(status.issuedPerDayZatoshi * 365)} ZEC`],
              ["Yearly inflation", `About ${percent(status.yearlyInflation)}`],
              [
                "Issued by the next halving",
                `${wholeZec(status.issuedAtNextHalvingZatoshi)} ZEC at block ${int.format(status.nextHalvingHeight)}`,
              ],
              [
                "Value of all issued ZEC",
                stats && stats.priceUsd > 0
                  ? `About ${bigUsd.format((status.issuedZatoshi / 1e8) * stats.priceUsd)} at today's price`
                  : "Live price not loaded",
              ],
            ]}
          />
        </div>
      ) : null}
      <p className={noteClass}>
        Counted from the block reward schedule, not read from an exchange. It includes reward that goes to
        development funding, some of which is held back and not yet spendable, so the amount in circulation is
        a little lower. Daily and yearly figures assume one block every 75 seconds.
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

const PERIODS = [
  { label: "Day", days: 1 },
  { label: "Week", days: 7 },
  { label: "Month", days: 30 },
  { label: "Year", days: 365 },
] as const;

const signedUsd = (value: number) => (value < 0 ? `−${usd(-value)}` : usd(value));

export function MiningPanel() {
  const [amount, setAmount] = useState("120");
  const [unit, setUnit] = useState<string>("1000");
  const [costs, setCosts] = useState({ poolFee: "", watts: "", kwh: "" });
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
      problem = message(e, "The estimate could not be computed.");
    }
  } else if (isError) problem = message(error, "The live network figures could not be loaded.");

  const price = stats?.priceUsd ?? 0;
  const profit = estimate
    ? miningProfit(estimate, price, {
        poolFeePercent: Number(costs.poolFee),
        powerWatts: Number(costs.watts),
        usdPerKwh: Number(costs.kwh),
      })
    : null;
  const overNetwork = stats !== undefined && stats.hashrate > 0 && hashrate > stats.hashrate;

  const cost = (key: keyof typeof costs, label: string, placeholder: string) => (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      <Input
        type="number"
        inputMode="decimal"
        min={0}
        placeholder={placeholder}
        value={costs[key]}
        onChange={(e) => setCosts({ ...costs, [key]: e.target.value })}
        className={fieldClass}
      />
    </label>
  );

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
      <div className="grid gap-3 sm:grid-cols-3">
        {cost("poolFee", "Pool fee, % (optional)", "1")}
        {cost("watts", "Power draw, watts (optional)", "1500")}
        {cost("kwh", "Electricity, $ per kWh (optional)", "0.10")}
      </div>
      {problem ? <Problem>{problem}</Problem> : null}
      {overNetwork ? (
        <Problem>That is more than the whole network's hashrate today, so the share is capped at 100%.</Problem>
      ) : null}
      {!estimate && !problem ? <Waiting>Reading the live network figures…</Waiting> : null}
      {estimate && profit ? (
        <div className="space-y-4 border-t border-code-border pt-4" data-testid="mining-result">
          <p className={headlineClass}>{zatoshiToZec(profit.netZatoshiPerDay)} ZEC per day</p>
          <Facts
            rows={[
              ["Share of the network", percent(estimate.networkShare, estimate.networkShare < 0.0001 ? 6 : 4)],
              ["Mining alone", `One block about every ${wait(estimate.daysPerBlock)}`],
              ["Before the pool fee", `${zatoshiToZec(estimate.zatoshiPerDay)} ZEC per day`],
              [
                "One whole ZEC takes",
                profit.netZatoshiPerDay > 0 ? `About ${wait(1e8 / profit.netZatoshiPerDay)} on average` : "Too little to tell",
              ],
              [
                "Break-even ZEC price",
                profit.powerUsdPerDay > 0 && profit.breakEvenPriceUsd !== null
                  ? `${usd(profit.breakEvenPriceUsd)} covers the electricity${price > 0 ? ` (now ${usd(price)})` : ""}`
                  : "Enter power draw and electricity price",
              ],
            ]}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] font-mono text-xs" data-testid="mining-table">
              <thead className="text-left text-code-muted">
                <tr>
                  <th className="pb-2 font-normal">Per</th>
                  <th className="pb-2 text-right font-normal">ZEC earned</th>
                  <th className="pb-2 text-right font-normal">In dollars</th>
                  <th className="pb-2 text-right font-normal">Electricity</th>
                  <th className="pb-2 text-right font-normal">Left over</th>
                </tr>
              </thead>
              <tbody>
                {PERIODS.map((period) => (
                  <tr key={period.label} className="border-t border-code-border">
                    <td className="py-1.5">{period.label}</td>
                    <td className="py-1.5 text-right tabular-nums">{zatoshiToZec(profit.netZatoshiPerDay * period.days)}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {profit.netUsdPerDay === null ? "—" : usd(profit.netUsdPerDay * period.days)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">{usd(profit.powerUsdPerDay * period.days)}</td>
                    <td
                      className={`py-1.5 text-right tabular-nums ${
                        profit.profitUsdPerDay !== null && profit.profitUsdPerDay < 0 ? "text-destructive" : "text-code-keyword"
                      }`}
                    >
                      {profit.profitUsdPerDay === null ? "—" : signedUsd(profit.profitUsdPerDay * period.days)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      <p className={noteClass}>
        An average, not a promise: real results vary with luck, and the network hashrate and price change every
        day, so longer periods are rougher. Miners receive {MINER_SHARE * 100}% of each block reward; the rest
        goes to development funding, and a network upgrade can change that split. Transaction fees and hardware
        costs are not included.
      </p>
    </Frame>
  );
}

const PAY_EXAMPLE = {
  address: "zs1e2tczyk2rw7u47kzxxee5g7ufkncdmlcz37yuu4espmcttlwfzanuglgzcqrjk22xwy57s4kz23",
  amount: "0.25",
  label: "Corner Coffee",
  memo: "Invoice 1042",
  message: "Thank you",
};

const EMPTY_PAYMENT = { address: "", amount: "", label: "", memo: "", message: "" };

function QrCode({ text }: { text: string }) {
  let matrix: boolean[][];
  try {
    matrix = qrMatrix(text);
  } catch {
    return <p className={noteClass}>This link is too long to fit in a QR code. Shorten the memo or note.</p>;
  }
  const size = matrix.length;
  const quiet = 4;
  return (
    <svg
      role="img"
      aria-label="QR code for the payment link"
      data-testid="pay-qr"
      viewBox={`${-quiet} ${-quiet} ${size + quiet * 2} ${size + quiet * 2}`}
      shapeRendering="crispEdges"
      className="size-48 shrink-0 bg-qr-paper text-qr-ink"
    >
      <path d={qrPath(matrix)} fill="currentColor" />
    </svg>
  );
}

export function PayPanel() {
  const [form, setForm] = useState(EMPTY_PAYMENT);
  const build = useMutation({ mutationFn: buildPaymentUri });
  const request = build.data;
  const memoBytes = new TextEncoder().encode(form.memo).length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    build.mutate(form);
  };

  const field = (key: keyof typeof form, label: string, placeholder: string) => (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      <Input
        placeholder={placeholder}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        autoComplete="off"
        autoCapitalize="off"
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
          {field("label", "Who is being paid (optional)", "Corner Coffee")}
        </div>
        {field("message", "Note to the payer (optional)", "Thank you")}
        {field("memo", `Memo (optional, shielded addresses only) · ${memoBytes} of ${MEMO_MAX_BYTES} bytes`, "Invoice 1042")}
        {memoBytes > MEMO_MAX_BYTES ? <Problem>The memo is too long. A memo holds at most {MEMO_MAX_BYTES} bytes.</Problem> : null}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" className={actionClass}>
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
          <button
            type="button"
            className={quietClass}
            onClick={() => {
              setForm(EMPTY_PAYMENT);
              build.reset();
            }}
          >
            Clear
          </button>
        </div>
      </form>
      {build.isError ? <Problem>{message(build.error, "The link could not be built.")}</Problem> : null}
      {request && !request.valid ? <Problem>{request.reason}</Problem> : null}
      {request?.valid ? (
        <div className="space-y-3 border-t border-code-border pt-4">
          <p className={captionClass}>Payment link</p>
          <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
            <QrCode text={request.uri} />
            <div className="min-w-0 space-y-3">
              <pre
                className="border border-code-border p-3 font-mono text-xs leading-5 break-all whitespace-pre-wrap text-code-keyword"
                data-testid="pay-result"
              >
                {request.uri}
              </pre>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <CopyButton value={request.uri} label="Copy link" />
                <a href={request.uri} className={quietClass}>
                  Open in a wallet on this device
                </a>
              </div>
              <Facts
                rows={[
                  ["Asks for", request.amountZec === null ? "Any amount, chosen by the payer" : `${request.amountZec} ZEC`],
                  ["Memo", request.memoBytes > 0 ? `${request.memoBytes} bytes, readable only by the receiver` : "None"],
                ]}
              />
            </div>
          </div>
        </div>
      ) : null}
      <p className={noteClass}>
        Built in your browser in the ZIP 321 format; nothing is sent anywhere. The payer scans the QR code or
        opens the link, then reviews and sends the payment from their own wallet. Not every wallet reads every
        field. The example address is made up for this page.
      </p>
    </Frame>
  );
}
