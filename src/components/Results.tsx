"use client";

import { useMemo } from "react";
import {
  CACHE_HIT_RATE,
  EASY_SHARE,
  FRONTIER_ROUTING_FACTOR,
  METERLINE_DISCOUNT,
  SWITCH_MARGIN,
  analyzeWorkload,
  type Lever,
} from "@/lib/engine";
import { toWorkloadLine, type FormLine } from "@/lib/schema";
import { TIER_LABEL, pct, usd } from "./format";

const LEVER_LABEL: Record<Lever, string> = {
  downgrade: "Switch to a cheaper model",
  routing: "Route easy requests to a small model",
  caching: "Prompt caching",
  batch: "Batch pricing",
  meterline: "Meterline committed capacity (20%)",
};

function Big({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      {note ? <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{note}</p> : null}
    </div>
  );
}

export function Results({ lines }: { lines: FormLine[] }) {
  const result = useMemo(() => analyzeWorkload(lines.map(toWorkloadLine)), [lines]);
  const labelFor = (id: string) => lines.find((l) => l.id === id)?.label.trim() || "Unnamed workload";
  const selfServeSavings = result.selfServeSavingsMonthly;

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <h2 id="results-heading" className="text-xl font-semibold">
        Your results
      </h2>

      <div className="grid gap-3 sm:grid-cols-3">
        <Big label="You spend today" value={usd(result.currentMonthly)} note="per month, at list prices" />
        <Big label="After changes you can make yourself" value={usd(result.optimisedSelfServeMonthly)} note="per month" />
        <Big label="Annual savings on your own" value={usd(selfServeSavings * 12)} note={`${usd(selfServeSavings)} per month`} />
      </div>

      {selfServeSavings < 50 ? (
        <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
          Your setup is already efficient: we found under {usd(50)} a month you could save by changing models or pricing options, so we are not going to invent more.
        </p>
      ) : null}

      {result.totalSavingsMonthly > 1000 ? (
        <p className="rounded-lg border border-indigo-300 bg-indigo-50 p-4 text-sm text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100">
          Meterline&apos;s committed capacity takes a further {usd(result.contributions.meterline)} a month off the optimised bill. In total that is {usd(result.totalSavingsMonthly)} a month ({usd(result.totalSavingsAnnual)} a year) saved against what you pay now.
        </p>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Meterline&apos;s flat {pct(METERLINE_DISCOUNT)} committed-capacity discount would take off a further {usd(result.contributions.meterline)} a month. We show it separately because it is a purchase, not a change you can make yourself.
        </p>
      )}

      <div>
        <h3 className="mb-2 font-semibold">Where the savings come from, in the order we apply them</h3>
        <ol className="space-y-1 text-sm">
          {(Object.keys(LEVER_LABEL) as Lever[]).map((lever) => (
            <li key={lever} className="flex justify-between gap-4 border-b border-zinc-100 py-1 dark:border-zinc-900">
              <span>{LEVER_LABEL[lever]}</span>
              <span className="tabular-nums">{usd(result.contributions[lever])} / month</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Each step is priced on the model that would serve the traffic after the previous step, so no saving is counted twice.
        </p>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold">Workload by workload</h3>
        {result.lines.map((r) => (
          <article key={r.lineId} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h4 className="font-semibold">{labelFor(r.lineId)}</h4>
            <p className="mt-1 text-sm">
              {r.current.name} <span aria-hidden>→</span> <span className="sr-only">changes to </span>
              <strong>{r.recommended.name}</strong>
              {r.routeTo ? ` (+ ${pct(r.routedShare)} of easy requests on ${r.routeTo.name})` : ""}
            </p>
            <p className="mt-1 text-sm tabular-nums">
              {usd(r.steps.current)} <span aria-hidden>→</span> <span className="sr-only">to </span>
              {usd(r.steps.afterBatch)} per month, saving {usd(r.selfServeSavings)}
            </p>
            <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{r.reason}</p>
            {r.changedModel || r.routeTo ? (
              <p className="mt-2 rounded-md bg-zinc-100 p-3 text-sm dark:bg-zinc-900">
                <strong>Test before you switch:</strong> run about 50 real examples from this workload through both models and compare the results. Our quality tiers come from public benchmarks and provider guidance, not from your data.
              </p>
            ) : null}
            <table className="mt-3 w-full text-left text-sm">
              <caption className="sr-only">Top options for this workload</caption>
              <thead className="text-xs text-zinc-500 dark:text-zinc-400">
                <tr>
                  <th scope="col" className="py-1 font-medium">Option</th>
                  <th scope="col" className="py-1 font-medium">Quality tier</th>
                  <th scope="col" className="py-1 text-right font-medium">Per month</th>
                </tr>
              </thead>
              <tbody>
                {r.options.map((o) => (
                  <tr key={o.model.id} className="border-t border-zinc-100 dark:border-zinc-900">
                    <td className="py-1">
                      {o.model.name}
                      {o.isCurrent ? " (current)" : ""}
                    </td>
                    <td className="py-1">{o.tier ? TIER_LABEL[o.tier] : "Unrated"}</td>
                    <td className="py-1 text-right tabular-nums">{usd(o.monthlyCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        ))}
      </div>

      <details open className="rounded-xl border border-zinc-200 p-4 text-sm dark:border-zinc-800">
        <summary className="cursor-pointer font-semibold">Assumptions behind these numbers</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-zinc-700 dark:text-zinc-300">
          <li>Prices are official list prices per token (see PRICING_SOURCES.md in the repository). A month is 30 days.</li>
          <li>Requests and token counts are exactly what you entered above. Values marked estimated are our guesses until you edit them.</li>
          <li>Caching: {pct(CACHE_HIT_RATE)} of the repeated prefix is served from cache, and the rest pays the provider&apos;s cache-write price.</li>
          <li>
            Routing: a share of easy requests goes to the cheapest efficient model. Assumed shares by task: {Object.entries(EASY_SHARE).map(([t, s]) => `${t} ${pct(s)}`).join(", ")}. Halved for &quot;must stay frontier&quot; ({pct(EASY_SHARE.chat * FRONTIER_ROUTING_FACTOR)} for chat).
          </li>
          <li>We only recommend a model switch if it saves more than {pct(SWITCH_MARGIN)} versus staying put.</li>
          <li>Meterline: a flat {pct(METERLINE_DISCOUNT)} off list price, applied to the bill after every other change.</li>
          <li>Quality: tiers are in MODEL_TIERS.md with a source for each placement. Several are judgment calls and say so.</li>
        </ul>
      </details>
    </section>
  );
}
