import { METERLINE_DISCOUNT, type Lever, type WorkloadResult } from "@/lib/engine";
import { pct, usd } from "./format";

const LEVERS: Array<[Exclude<Lever, "meterline">, string]> = [
  ["downgrade", "Cheaper model"],
  ["routing", "Routing easy requests"],
  ["caching", "Prompt caching"],
  ["batch", "Batch pricing"],
];

interface Row {
  key: string;
  label: string;
  value: string;
  /** Where the bar starts and how long it is, in dollars. */
  from: number;
  size: number;
  kind: "total" | "saving" | "meterline";
}

/** The bill as a staircase: each lever starts where the previous one left off, so nothing counts twice. */
function toRows(result: WorkloadResult): Row[] {
  const total = (key: string, label: string, amount: number): Row => ({ key, label, value: usd(amount), from: 0, size: amount, kind: "total" });
  let left = result.currentMonthly;
  const step = (key: string, label: string, saving: number, kind: Row["kind"]): Row => {
    left -= saving;
    return { key, label, value: saving < 0.005 ? "No saving" : `−${usd(saving)}`, from: Math.max(0, left), size: saving, kind };
  };
  return [
    total("today", "Today", result.currentMonthly),
    ...LEVERS.map(([lever, label]) => step(lever, label, result.contributions[lever], "saving")),
    total("after", "After your changes", result.optimisedSelfServeMonthly),
    step("meterline", `Meterline, ${pct(METERLINE_DISCOUNT)} off`, result.contributions.meterline, "meterline"),
  ];
}

const BAR: Record<Row["kind"], string> = { total: "bg-bar-total", saving: "bg-bar-saving", meterline: "bg-bar-meterline" };

export function SavingsChart({ result }: { result: WorkloadResult }) {
  const scale = result.currentMonthly || 1;
  return (
    <figure>
      <ol className="space-y-2.5">
        {toRows(result).map((row) => (
          <li key={row.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 text-sm sm:grid-cols-[11rem_1fr_6rem]">
            <span className={row.kind === "total" ? "font-semibold" : ""}>{row.label}</span>
            <span className={`text-right tabular-nums sm:order-last ${row.kind === "total" ? "font-semibold" : ""}`}>{row.value}</span>
            <span aria-hidden className="relative col-span-2 h-5 sm:col-span-1">
              {row.size > 0 ? (
                <span
                  className={`absolute inset-y-0 min-w-0.5 rounded-sm ${BAR[row.kind]}`}
                  style={{ left: `${(row.from / scale) * 100}%`, width: `${(row.size / scale) * 100}%` }}
                />
              ) : null}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
        Dollars per month. Each step is priced on the model left after the step above it, so no saving is counted twice. Meterline is separate because it is something you buy.
      </figcaption>
    </figure>
  );
}
