import type { Lever, LineResult } from "./engine";

/** Turns engine numbers into plain sentences. No prices or savings are calculated here. */

export type Option = LineResult["options"][number];

/** One honest sentence on what choosing this option costs or gains you, compared with today's model. */
export function tradeoff(option: Option, result: LineResult): string {
  if (option.isCurrent) return "No migration and no quality risk. You only change how you call it.";
  const today = result.currentTier;
  const newProvider = option.model.provider !== result.current.provider;
  const cost = option.monthlyCost > result.steps.current ? "Costs more than you pay today. " : "";
  const effort = newProvider ? "Means a new provider and API." : "Same provider, so a small code change.";
  if (option.tier === undefined || today === undefined) return `${cost}We have no quality rating to compare with today's model. ${effort}`;
  if (option.tier > today) return `${cost}A lower quality tier than you use today, so test it first. ${effort}`;
  if (option.tier < today) return `${cost}A higher quality tier than you use today. ${effort}`;
  return `${cost}The same quality tier as today, though answers will still differ. ${effort}`;
}

export interface Action {
  lineId: string;
  lever: Exclude<Lever, "meterline">;
  title: string;
  test: string;
  monthlySaving: number;
}

/** Below this monthly self-serve saving we tell people their setup is already efficient. */
export const EFFICIENT_BELOW_USD = 50;

/** Above this total monthly saving we bring up Meterline and offer a call. */
export const METERLINE_FROM_USD = 1000;

/** Savings below this are left out of the list: not worth an engineer's time. */
export const MIN_ACTION_USD = 1;

/** Every change worth making across all workloads, biggest saving first. */
export function rankActions(results: LineResult[]): Action[] {
  const actions = results.flatMap((r): Action[] => {
    const c = r.contributions;
    const target = r.recommended.name;
    return [
      {
        lineId: r.lineId, lever: "downgrade", monthlySaving: c.downgrade,
        title: `Switch from ${r.current.name} to ${target}`,
        test: "Run about 50 of your own examples through both models and compare the answers.",
      },
      {
        lineId: r.lineId, lever: "routing", monthlySaving: c.routing,
        title: `Send the easiest ${Math.round(r.routedShare * 100)}% of requests to ${r.routeTo?.name ?? "a small model"}`,
        test: "Check that you can tell easy requests apart, and that the small model gets them right.",
      },
      {
        lineId: r.lineId, lever: "caching", monthlySaving: c.caching,
        title: "Cache the repeated part of the prompt",
        test: "Put the repeated text first, then check the cached-token count in the API response.",
      },
      {
        lineId: r.lineId, lever: "batch", monthlySaving: c.batch,
        title: "Send work that can wait to the batch API",
        test: "Confirm that nothing downstream needs the answer in under 24 hours.",
      },
    ];
  });
  return actions.filter((a) => a.monthlySaving >= MIN_ACTION_USD).sort((a, b) => b.monthlySaving - a.monthlySaving);
}
