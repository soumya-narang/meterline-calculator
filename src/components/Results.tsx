"use client";

import { useMemo } from "react";
import { EFFICIENT_BELOW_USD, METERLINE_FROM_USD, rankActions, tradeoff } from "@/lib/advice";
import {
  CACHE_HIT_RATE,
  EASY_SHARE,
  FRONTIER_ROUTING_FACTOR,
  METERLINE_DISCOUNT,
  SWITCH_MARGIN,
  analyzeWorkload,
  type LineResult,
  type WorkloadResult,
} from "@/lib/engine";
import { toWorkloadLine } from "@/lib/schema";
import type { ReportLine } from "@/lib/reports";
import { SavingsChart } from "./SavingsChart";
import { TIER_LABEL, pct, usd } from "./format";

function Headline({ result, shared }: { result: WorkloadResult; shared: boolean }) {
  const saving = result.selfServeSavingsMonthly;
  const efficient = saving < EFFICIENT_BELOW_USD;
  return (
    <div className="rounded-2xl bg-panel p-6 text-white sm:p-9">
      {efficient ? (
        <>
          <p className="text-3xl font-semibold tracking-tight sm:text-4xl">{shared ? "This setup is already efficient." : "Your setup is already efficient."}</p>
          <p className="mt-3 max-w-prose text-panel-soft">
            {saving < 0.01 ? "We found nothing worth changing." : `The possible saving is about ${usd(saving)} a month. That is unlikely to be worth the engineering time.`}
          </p>
        </>
      ) : (
        <p>
          <span className="block text-lg text-panel-soft">{shared ? "This setup could save" : "You could save"}</span>
          <span className="block text-6xl font-semibold tracking-tighter tabular-nums sm:text-8xl">{usd(saving * 12)}</span>
          <span className="block text-lg text-panel-soft">a year, with changes any team can make itself</span>
        </p>
      )}
      <dl className="mt-8 grid gap-5 border-t border-white/20 pt-5 sm:grid-cols-2">
        <div>
          <dt className="text-panel-soft">Spend today</dt>
          <dd className="text-2xl font-semibold tabular-nums">{usd(result.currentMonthly)} a month</dd>
        </div>
        <div>
          <dt className="text-panel-soft">After the changes{efficient || !result.currentMonthly ? "" : `, ${pct(saving / result.currentMonthly)} less`}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{usd(result.optimisedSelfServeMonthly)} a month</dd>
        </div>
      </dl>
    </div>
  );
}

function Workload({ result: r, label }: { result: LineResult; label: string }) {
  return (
    <article className="border-t border-zinc-200 pt-6 dark:border-zinc-800">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h4 className="text-lg font-semibold">{label}</h4>
        <p className="tabular-nums">
          {usd(r.steps.current)} to {usd(r.steps.afterBatch)} a month
          {r.selfServeSavings >= 0.01 ? <strong className="text-accent">, saves {usd(r.selfServeSavings)}</strong> : null}
        </p>
      </div>
      <p className="mt-2 max-w-prose text-zinc-700 dark:text-zinc-300">
        {r.changedModel ? `Today this runs on ${r.current.name}. ` : ""}
        {r.reason}
      </p>
      <h5 className="mt-5 text-sm font-semibold">Best {r.options.length === 1 ? "option" : "options"}</h5>
      <ul className="mt-2 grid gap-3 sm:grid-cols-3">
        {r.options.map((o) => {
          const picked = o.model.id === r.recommended.id;
          return (
            <li key={o.model.id} className={`rounded-lg border p-4 text-sm ${picked ? "border-accent ring-1 ring-accent" : "border-zinc-200 dark:border-zinc-800"}`}>
              <p className="font-semibold">{o.model.name}</p>
              <p className="text-accent">{picked && o.isCurrent ? "Our pick: keep it" : picked ? "Our pick" : o.isCurrent ? "In use today" : "\u00a0"}</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">{usd(o.monthlyCost)}</p>
              <p className="text-zinc-600 dark:text-zinc-400">a month, with every lever applied</p>
              <p className="mt-2 tabular-nums">
                {usd(o.model.input)} in, {usd(o.model.output)} out per 1M tokens
              </p>
              <p>Quality tier: {o.tier ? TIER_LABEL[o.tier] : "Unrated"}</p>
              <p className="mt-2 text-zinc-600 dark:text-zinc-400">{tradeoff(o, r)}</p>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

/** `shared` is true on the public page, where the reader is not the person who made the report. */
export function Results({ lines, shared = false }: { lines: ReportLine[]; shared?: boolean }) {
  const result = useMemo(() => analyzeWorkload(lines.map(toWorkloadLine)), [lines]);
  const actions = useMemo(() => rankActions(result.lines), [result]);
  const labelFor = (id: string) => lines.find((l) => l.id === id)?.label.trim() || "Unnamed workload";

  return (
    <section aria-labelledby="results-heading" className="space-y-12">
      <div className="space-y-4">
        <h2 id="results-heading" className="text-xl font-semibold">
          {shared ? "The results" : "Your results"}
        </h2>
        <Headline result={result} shared={shared} />
      </div>

      <div className="space-y-5">
        <h3 className="text-xl font-semibold">How the bill comes down</h3>
        <SavingsChart result={result} />
        {result.totalSavingsMonthly > METERLINE_FROM_USD ? (
          <div className="rounded-lg border-l-4 border-bar-meterline bg-amber-50 p-5 dark:bg-amber-950/30">
            <p className="text-lg font-semibold">Meterline can take off another {usd(result.contributions.meterline)} a month</p>
            <p className="mt-1 max-w-prose text-zinc-700 dark:text-zinc-300">
              Meterline sells committed capacity at a flat {pct(METERLINE_DISCOUNT)} below list price. On top of your own changes, that brings the total to {usd(result.totalSavingsMonthly)} a month, or {usd(result.totalSavingsAnnual)} a year.
            </p>
            {shared ? null : (
              <a href="#save" className="mt-3 inline-block font-medium underline underline-offset-4 focus:outline-2 focus:outline-offset-2 focus:outline-accent">
                Ask for a call
              </a>
            )}
          </div>
        ) : null}
      </div>

      {actions.length > 0 ? (
        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-semibold">What to test first</h3>
            <p className="mt-1 max-w-prose text-zinc-600 dark:text-zinc-400">
              Biggest saving first. Our quality tiers come from public benchmarks and provider guidance, not your data, so test before you switch.
            </p>
          </div>
          <ol className="divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {actions.map((a) => (
              <li key={`${a.lineId}-${a.lever}`} className="grid grid-cols-[1fr_auto] gap-x-6 py-4">
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {labelFor(a.lineId)}. {a.test}
                  </p>
                </div>
                <p className="text-right font-semibold tabular-nums">
                  {usd(a.monthlySaving)} <span className="block text-sm font-normal text-zinc-600 dark:text-zinc-400">a month</span>
                </p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Each saving assumes you also made the earlier changes for that workload, in the order shown in the chart.</p>
        </div>
      ) : null}

      <div className="space-y-6">
        <h3 className="text-xl font-semibold">Workload by workload</h3>
        {result.lines.map((r) => (
          <Workload key={r.lineId} result={r} label={labelFor(r.lineId)} />
        ))}
      </div>

      <details open className="rounded-lg border border-zinc-200 p-5 text-sm dark:border-zinc-800">
        <summary className="cursor-pointer font-semibold">Assumptions behind these numbers</summary>
        <ul className="mt-3 max-w-prose list-disc space-y-1.5 pl-5 text-zinc-700 dark:text-zinc-300">
          <li>Prices are official list prices per token. Every one is listed with its source in PRICING_SOURCES.md. A month is 30 days.</li>
          <li>Requests and token counts are what the form says. Values marked estimated are our guesses until you edit them.</li>
          <li>Caching: {pct(CACHE_HIT_RATE)} of the repeated input is served from cache, and the rest pays the provider&apos;s cache-write price. Providers do not cache short text, so there is no saving if the repeated part is below their minimum (64 to 4,096 tokens).</li>
          <li>
            Routing: a share of requests is easy enough for the cheapest efficient model. We assume {Object.entries(EASY_SHARE).map(([t, s]) => `${pct(s)} for ${t}`).join(", ")}, and {pct(FRONTIER_ROUTING_FACTOR)} of that if you need frontier quality.
          </li>
          <li>We only suggest a new model if it saves more than {pct(SWITCH_MARGIN)} compared with staying put. If two options cost within {pct(SWITCH_MARGIN)} of each other, we prefer your current provider.</li>
          <li>Meterline: a flat {pct(METERLINE_DISCOUNT)} off list price, applied to the bill after every other change.</li>
          <li>Quality tiers are in MODEL_TIERS.md with a source for each. Several are judgment calls and say so.</li>
        </ul>
      </details>
    </section>
  );
}
