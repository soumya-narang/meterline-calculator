import { monthlyCost } from "./cost";
import { MODELS, type ModelInfo, type Provider } from "./models";
import { MAX_TIER_FOR, TIERS, type QualityNeed, type TaskType, type Tier, type TierTable } from "./tiers";

/* ------------------------------------------------------------------ *
 * Assumptions. Each is documented in ARCHITECTURE.md and MODEL_TIERS.md.
 * ------------------------------------------------------------------ */

/** Meterline's committed-capacity discount: a flat 20% off list price. */
export const METERLINE_DISCOUNT = 0.2;
/** Of the cacheable prefix tokens, the share that is served from cache. The rest pay the write price. */
export const CACHE_HIT_RATE = 0.8;
/** Minimum cacheable prefix we assume where a provider does not publish one (DeepSeek, Together AI). */
export const DEFAULT_CACHE_MIN_TOKENS = 1024;
/** Hours in a month, for per-hour cache storage fees. */
export const MONTH_HOURS = 730;
/** A switch must beat the best "stay on the current model" plan by this much, or we don't recommend it. */
export const SWITCH_MARGIN = 0.05;
/**
 * Routing: share of requests a small model can handle, by task. Deliberately below
 * RouteLLM's best reported results (arXiv 2406.18665) because we cannot see the user's traffic.
 */
export const EASY_SHARE: Record<TaskType, number> = {
  chat: 0.5, classification: 0.8, summarisation: 0.5, code: 0.2, rag: 0.4, agentic: 0.1,
};
/** "Must stay frontier" users get half the routing share: they told us quality matters most. */
export const FRONTIER_ROUTING_FACTOR = 0.5;

/* ------------------------------------------------------------------ */

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: QualityNeed;
  /** 0..1 share of input tokens that is an identical repeated prefix. */
  repeatedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24 hours. */
  batchableShare: number;
}

export interface EngineOptions {
  catalog?: ModelInfo[];
  tiers?: TierTable;
  excludeProviders?: Provider[];
}

export type Lever = "downgrade" | "routing" | "caching" | "batch" | "meterline";

/** Running monthly cost after each lever, applied in this order. */
export interface Steps {
  current: number;
  afterDowngrade: number;
  afterRouting: number;
  afterCaching: number;
  afterBatch: number;
  afterMeterline: number;
}

export interface Plan {
  model: ModelInfo;
  /** Small model that takes the easy share, if routing helps. */
  routeTo: ModelInfo | null;
  routedShare: number;
  tier: Tier | undefined;
  steps: Steps;
}

export interface LineResult {
  lineId: string;
  current: ModelInfo;
  /** Quality tier of today's model for this task; undefined if we have not rated it. */
  currentTier: Tier | undefined;
  recommended: ModelInfo;
  changedModel: boolean;
  routeTo: ModelInfo | null;
  routedShare: number;
  steps: Steps;
  contributions: Record<Lever, number>;
  /** Savings you can capture yourself (no Meterline). */
  selfServeSavings: number;
  /** Self-serve savings plus Meterline's discount. */
  totalSavings: number;
  options: Array<{ model: ModelInfo; tier: Tier | undefined; monthlyCost: number; isCurrent: boolean }>;
  reason: string;
}

export interface WorkloadResult {
  lines: LineResult[];
  currentMonthly: number;
  optimisedSelfServeMonthly: number;
  optimisedWithMeterlineMonthly: number;
  contributions: Record<Lever, number>;
  selfServeSavingsMonthly: number;
  totalSavingsMonthly: number;
  totalSavingsAnnual: number;
}

interface PriceSet {
  input: number;
  output: number;
  cachedRead?: number;
  cacheWrite?: number;
  cacheMinTokens: number;
  storagePerMTokHour?: number;
}

export function validateLine(line: WorkloadLine): void {
  const nonNeg = [line.requestsPerMonth, line.inputTokens, line.outputTokens];
  if (nonNeg.some((n) => !Number.isFinite(n) || n < 0)) {
    throw new RangeError(`Line ${line.id}: requests and token counts must be non-negative numbers`);
  }
  for (const s of [line.repeatedPrefixShare, line.batchableShare]) {
    if (!Number.isFinite(s) || s < 0 || s > 1) {
      throw new RangeError(`Line ${line.id}: shares must be between 0 and 1`);
    }
  }
}

function standardPrices(m: ModelInfo): PriceSet {
  return { input: m.input, output: m.output, cachedRead: m.cachedRead, cacheWrite: m.cacheWrite, cacheMinTokens: m.cacheMinTokens ?? DEFAULT_CACHE_MIN_TOKENS, storagePerMTokHour: m.cacheStoragePerMTokHour };
}

function batchPrices(m: ModelInfo): PriceSet | null {
  if (!m.batch) return null;
  return { input: m.batch.input, output: m.batch.output, cachedRead: m.batch.cachedRead, cacheWrite: m.batch.cacheWrite, cacheMinTokens: m.cacheMinTokens ?? DEFAULT_CACHE_MIN_TOKENS, storagePerMTokHour: m.cacheStoragePerMTokHour };
}

/** Cost of `share` of the line's requests at the given prices, with no caching. */
function plainCost(line: WorkloadLine, p: PriceSet, share: number): number {
  return monthlyCost(
    { requestsPerMonth: line.requestsPerMonth * share, inputTokens: line.inputTokens, outputTokens: line.outputTokens },
    { inputPerMTok: p.input, outputPerMTok: p.output },
  );
}

/**
 * Cost with prefix caching. Never worse than `plainCost`: if caching would cost more, we don't use it.
 * Providers ignore prefixes below a minimum size, so short prompts get no saving at all.
 */
function cachedCost(line: WorkloadLine, p: PriceSet, share: number): number {
  const plain = plainCost(line, p, share);
  if (p.cachedRead === undefined || line.repeatedPrefixShare === 0 || share === 0) return plain;
  const prefix = line.inputTokens * line.repeatedPrefixShare;
  if (prefix < p.cacheMinTokens) return plain;
  const rest = line.inputTokens - prefix;
  const writePrice = p.cacheWrite ?? p.input;
  const inputPerRequest =
    rest * p.input + prefix * (CACHE_HIT_RATE * p.cachedRead + (1 - CACHE_HIT_RATE) * writePrice);
  const requests = line.requestsPerMonth * share;
  let cost = (requests * (inputPerRequest + line.outputTokens * p.output)) / 1_000_000;
  if (p.storagePerMTokHour) cost += (prefix / 1_000_000) * p.storagePerMTokHour * MONTH_HOURS;
  return Math.min(cost, plain);
}

/** Cost with caching, and with the batchable share sent to the batch API where that is cheaper still. */
function batchedCost(line: WorkloadLine, m: ModelInfo, share: number): number {
  const cached = cachedCost(line, standardPrices(m), share);
  const bp = batchPrices(m);
  if (!bp || line.batchableShare === 0) return cached;
  const batchSide = bp.cachedRead === undefined ? plainCost(line, bp, share) : cachedCost(line, bp, share);
  const b = line.batchableShare;
  return (1 - b) * cached + b * Math.min(cached, batchSide);
}

function tierOf(m: ModelInfo, task: TaskType, tiers: TierTable): Tier | undefined {
  return tiers[m.id]?.[task];
}

function meetsQuality(tier: Tier | undefined, quality: QualityNeed): boolean {
  return tier !== undefined && tier <= MAX_TIER_FOR[quality];
}

/**
 * The cheapest item, unless one from the user's current provider costs within SWITCH_MARGIN of it.
 * A second contract, API and data review is not worth a few percent.
 */
function cheapest<T>(items: T[], costOf: (item: T) => number, isSameProvider: (item: T) => boolean): T | undefined {
  const lowest = (list: T[]) => list.reduce<T | undefined>((a, b) => (a === undefined || costOf(b) < costOf(a) ? b : a), undefined);
  const best = lowest(items);
  const closeToHome = lowest(items.filter(isSameProvider));
  if (best === undefined || closeToHome === undefined) return best;
  return costOf(closeToHome) * (1 - SWITCH_MARGIN) <= costOf(best) ? closeToHome : best;
}

/** Run the fixed lever order for one candidate model. */
function buildPlan(
  line: WorkloadLine,
  current: ModelInfo,
  candidate: ModelInfo,
  routeTarget: ModelInfo | null,
  tiers: TierTable,
): Plan {
  const std = (m: ModelInfo, share: number) => plainCost(line, standardPrices(m), share);

  const c0 = std(current, 1);
  const afterDowngrade = std(candidate, 1);

  const easy = EASY_SHARE[line.task] * (line.quality === "frontier" ? FRONTIER_ROUTING_FACTOR : 1);
  const routes = routeTarget !== null && routeTarget.id !== candidate.id && std(routeTarget, 1) < afterDowngrade;
  const routedShare = routes ? easy : 0;
  const afterRouting = routes
    ? std(candidate, 1 - routedShare) + std(routeTarget as ModelInfo, routedShare)
    : afterDowngrade;

  // Caching and batch are priced on the models that will actually serve the traffic.
  const segments: Array<[ModelInfo, number]> = routes
    ? [[candidate, 1 - routedShare], [routeTarget as ModelInfo, routedShare]]
    : [[candidate, 1]];
  const afterCaching = segments.reduce((sum, [m, s]) => sum + cachedCost(line, standardPrices(m), s), 0);
  const afterBatch = segments.reduce((sum, [m, s]) => sum + batchedCost(line, m, s), 0);

  return {
    model: candidate,
    routeTo: routes ? routeTarget : null,
    routedShare,
    tier: tierOf(candidate, line.task, tiers),
    steps: {
      current: c0,
      afterDowngrade,
      afterRouting,
      afterCaching,
      afterBatch,
      afterMeterline: afterBatch * (1 - METERLINE_DISCOUNT),
    },
  };
}

function describe(line: WorkloadLine, current: ModelInfo, plan: Plan, contributions: Record<Lever, number>): string {
  const self = contributions.downgrade + contributions.routing + contributions.caching + contributions.batch;
  // Staying put is cheap, but not a plan, when the provider is switching the model off.
  const warning = current.retired && plan.model.id === current.id ? ` ${current.name} is being retired by its provider, so plan a replacement.` : "";
  if (self < 0.01) {
    return `${current.name} is already a cost-efficient choice for this workload; we found no self-serve savings.${warning}`;
  }
  const parts: string[] = [];
  if (plan.model.id !== current.id) {
    parts.push(`move to ${plan.model.name} (tier ${plan.tier} for ${line.task}, which meets your "${line.quality.replace("_", " ")}" requirement)`);
  }
  if (plan.routeTo) {
    parts.push(`send the easiest ${Math.round(plan.routedShare * 100)}% of requests to ${plan.routeTo.name}`);
  }
  if (contributions.caching > 0.01) parts.push("cache the repeated prefix");
  if (contributions.batch > 0.01) parts.push("batch the traffic that can wait");
  return `${parts[0].charAt(0).toUpperCase()}${parts[0].slice(1)}${parts.slice(1).map((p) => `, ${p}`).join("")}.${warning}`;
}

export function analyzeLine(line: WorkloadLine, options: EngineOptions = {}): LineResult {
  validateLine(line);
  const catalog = options.catalog ?? MODELS;
  const tiers = options.tiers ?? TIERS;
  const excluded = new Set(options.excludeProviders ?? []);
  const current = catalog.find((m) => m.id === line.modelId);
  if (!current) throw new Error(`Unknown model id: ${line.modelId}`);

  const usable = catalog.filter((m) => (!excluded.has(m.provider) && !m.retired) || m.id === current.id);
  const currentStd = plainCost(line, standardPrices(current), 1);

  // Routing target: the cheapest "efficient" (tier 3) model for this task.
  const sameProvider = (m: ModelInfo) => m.provider === current.provider;
  const efficient = usable.filter((m) => tierOf(m, line.task, tiers) === 3);
  const routeTarget = cheapest(efficient, (m) => plainCost(line, standardPrices(m), 1), sameProvider) ?? null;

  // Candidates: the current model, plus models that meet the quality bar and are cheaper at list price.
  const candidates = usable.filter(
    (m) => m.id === current.id || (meetsQuality(tierOf(m, line.task, tiers), line.quality) && plainCost(line, standardPrices(m), 1) <= currentStd),
  );
  const plans = candidates.map((m) => buildPlan(line, current, m, routeTarget, tiers));
  const stay = plans.find((p) => p.model.id === current.id) as Plan;
  const best = cheapest(plans, (p) => p.steps.afterBatch, (p) => sameProvider(p.model)) as Plan;
  const chosen = best.model.id !== current.id && best.steps.afterBatch > stay.steps.afterBatch * (1 - SWITCH_MARGIN) ? stay : best;

  // The comparison always shows our pick first, then the next cheapest models that are good enough.
  // If fewer than three are cheaper than today's model, pricier ones fill the gap.
  const byCost = (a: Plan, b: Plan) => a.steps.afterBatch - b.steps.afterBatch;
  const pricier = usable
    .filter((m) => !candidates.includes(m) && meetsQuality(tierOf(m, line.task, tiers), line.quality))
    .map((m) => buildPlan(line, current, m, routeTarget, tiers));
  const others = [...plans.filter((p) => p !== chosen).sort(byCost), ...pricier.sort(byCost)];

  const s = chosen.steps;
  const contributions: Record<Lever, number> = {
    downgrade: s.current - s.afterDowngrade,
    routing: s.afterDowngrade - s.afterRouting,
    caching: s.afterRouting - s.afterCaching,
    batch: s.afterCaching - s.afterBatch,
    meterline: s.afterBatch - s.afterMeterline,
  };

  return {
    lineId: line.id,
    current,
    currentTier: stay.tier,
    recommended: chosen.model,
    changedModel: chosen.model.id !== current.id,
    routeTo: chosen.routeTo,
    routedShare: chosen.routedShare,
    steps: s,
    contributions,
    selfServeSavings: s.current - s.afterBatch,
    totalSavings: s.current - s.afterMeterline,
    options: [chosen, ...others]
      .slice(0, 3)
      .map((p) => ({ model: p.model, tier: p.tier, monthlyCost: p.steps.afterBatch, isCurrent: p.model.id === current.id })),
    reason: describe(line, current, chosen, contributions),
  };
}

export function analyzeWorkload(lines: WorkloadLine[], options: EngineOptions = {}): WorkloadResult {
  const results = lines.map((l) => analyzeLine(l, options));
  const sum = (f: (r: LineResult) => number) => results.reduce((t, r) => t + f(r), 0);
  const contributions: Record<Lever, number> = {
    downgrade: sum((r) => r.contributions.downgrade),
    routing: sum((r) => r.contributions.routing),
    caching: sum((r) => r.contributions.caching),
    batch: sum((r) => r.contributions.batch),
    meterline: sum((r) => r.contributions.meterline),
  };
  const totalSavingsMonthly = sum((r) => r.totalSavings);
  return {
    lines: results,
    currentMonthly: sum((r) => r.steps.current),
    optimisedSelfServeMonthly: sum((r) => r.steps.afterBatch),
    optimisedWithMeterlineMonthly: sum((r) => r.steps.afterMeterline),
    contributions,
    selfServeSavingsMonthly: sum((r) => r.selfServeSavings),
    totalSavingsMonthly,
    totalSavingsAnnual: totalSavingsMonthly * 12,
  };
}