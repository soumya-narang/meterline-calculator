import { describe, expect, it } from "vitest";
import { analyzeLine, analyzeWorkload, METERLINE_DISCOUNT, CACHE_HIT_RATE, type WorkloadLine } from "./engine";
import { MODELS, type ModelInfo } from "./models";
import { TASK_TYPES, TIERS, type TierTable } from "./tiers";

/*
 * These tests use a tiny made-up catalog so they check the maths, not today's
 * prices. A separate test at the bottom checks the real catalog's integrity.
 */
const big: ModelInfo = {
  id: "t/big", provider: "openai", name: "Big", sizeClass: "flagship",
  input: 10, output: 30, cachedRead: 1, cacheMinTokens: 1, batch: { input: 5, output: 15, cachedRead: 0.5 },
};
const mid: ModelInfo = {
  id: "t/mid", provider: "anthropic", name: "Mid", sizeClass: "mid",
  input: 2, output: 6, cachedRead: 0.2, cacheWrite: 2.5, cacheMinTokens: 1, batch: { input: 1, output: 3 },
};
const small: ModelInfo = {
  id: "t/small", provider: "mistral", name: "Small", sizeClass: "small",
  input: 0.2, output: 0.6, cachedRead: 0.02, cacheMinTokens: 1,
};
const catalog = [big, mid, small];
const tiers: TierTable = {
  "t/big": { chat: 1, classification: 1 },
  "t/mid": { chat: 2, classification: 2 },
  "t/small": { chat: 3, classification: 3 },
};

const base: WorkloadLine = {
  id: "l1", modelId: "t/big", requestsPerMonth: 100_000, inputTokens: 1_000, outputTokens: 200,
  task: "chat", quality: "good_enough", repeatedPrefixShare: 0, batchableShare: 0,
};
const run = (over: Partial<WorkloadLine>, extra: object = {}) =>
  analyzeLine({ ...base, ...over }, { catalog, tiers, ...extra });
// Same, but with no efficient (tier 3) model in the catalog, so routing cannot kick in
// and each lever can be checked in isolation.
const runNoRouting = (over: Partial<WorkloadLine>) =>
  analyzeLine({ ...base, ...over }, { catalog: [big, mid], tiers });

describe("current spend", () => {
  it("matches a hand calculation", () => {
    // 100k requests x (1,000 in x $10 + 200 out x $30) / 1M = 100,000 x 16,000 / 1M = $1,600
    expect(run({}).steps.current).toBeCloseTo(1600, 6);
  });
});

describe("model downgrade", () => {
  it("picks the cheapest model that meets the quality bar", () => {
    const r = run({ quality: "good_enough" });
    expect(r.recommended.id).toBe("t/mid"); // small is tier 3, which is below "good enough"
    expect(r.changedModel).toBe(true);
  });

  it("never recommends a model below a 'must stay frontier' requirement", () => {
    const r = run({ quality: "frontier" });
    expect(r.recommended.id).toBe("t/big");
    expect(r.contributions.downgrade).toBe(0);
  });

  it("never recommends a model that is unrated for the task", () => {
    const r = run({ task: "code", quality: "cheapest" }); // no model is rated for code in this catalog
    expect(r.recommended.id).toBe("t/big");
  });

  it("respects excluded providers", () => {
    const r = run({ quality: "cheapest" }, { excludeProviders: ["mistral"] });
    expect(r.recommended.id).toBe("t/mid");
  });
});

describe("prompt caching", () => {
  it("prices cache hits and writes with the model's real cache pricing", () => {
    const r = runNoRouting({ modelId: "t/mid", quality: "good_enough", repeatedPrefixShare: 0.5 });
    // Stays on mid (cheapest model that meets the bar). Prefix = 500 tokens.
    // input per request = 500 x $2 + 500 x (0.8 x $0.2 + 0.2 x $2.5) = 1,000 + 500 x 0.66 = 1,330
    // total = 100k x (1,330 + 200 x $6) / 1M = $253
    expect(r.steps.afterCaching).toBeCloseTo(253, 6);
    expect(r.contributions.caching).toBeCloseTo(r.steps.afterRouting - 253, 6);
  });

  it("saves nothing when the repeated part is below the provider's minimum size", () => {
    // 1,000 input tokens, half repeated = a 500-token prefix.
    const cachingWithMinimum = (cacheMinTokens: number) =>
      analyzeLine({ ...base, modelId: "t/mid", repeatedPrefixShare: 0.5 }, { catalog: [{ ...mid, cacheMinTokens }], tiers }).contributions.caching;
    expect(cachingWithMinimum(501)).toBe(0);
    expect(cachingWithMinimum(500)).toBeGreaterThan(0);
  });

  it("is skipped when it would cost more than not caching", () => {
    // Write price far above list price and few cache hits would make caching a loss.
    const pricey: ModelInfo = { ...mid, id: "t/pricey", cachedRead: 1.9, cacheWrite: 20 };
    const r = analyzeLine(
      { ...base, modelId: "t/pricey", quality: "frontier", repeatedPrefixShare: 0.9 },
      { catalog: [pricey], tiers: { "t/pricey": { chat: 1 } } },
    );
    expect(r.contributions.caching).toBe(0);
  });
});

describe("model comparison", () => {
  it("prefers the current provider when it costs within 5% of the cheapest", () => {
    const pickWith = (input: number) => {
      const sibling: ModelInfo = { ...mid, id: "t/sibling", provider: big.provider, input };
      const withSibling: TierTable = { ...tiers, "t/sibling": { chat: 2 } };
      return analyzeLine(base, { catalog: [big, mid, sibling], tiers: withSibling }).recommended.id;
    };
    expect(pickWith(2.1)).toBe("t/sibling"); // $330 against $320: 3% more, so stay close to home
    expect(pickWith(3)).toBe("t/mid"); // $420 against $320: worth moving
  });

  it("shows our pick first, then fills up with pricier models when nothing is cheaper", () => {
    const r = run({ modelId: "t/small", quality: "good_enough" });
    expect(r.options.map((o) => o.model.id)).toEqual(["t/small", "t/mid", "t/big"]);
    expect(r.recommended.id).toBe("t/small");
  });
});

describe("batch pricing", () => {
  it("applies only to the share of traffic that can wait", () => {
    const half = runNoRouting({ modelId: "t/mid", quality: "good_enough", batchableShare: 0.5 });
    const all = runNoRouting({ modelId: "t/mid", quality: "good_enough", batchableShare: 1 });
    // mid batch is 50% off: all-batch saves half of the cost, half-batch saves a quarter.
    expect(all.contributions.batch).toBeCloseTo(all.steps.afterCaching * 0.5, 6);
    expect(half.contributions.batch).toBeCloseTo(half.steps.afterCaching * 0.25, 6);
  });

  it("gives nothing for a model with no batch discount", () => {
    const r = run({ modelId: "t/small", quality: "cheapest", batchableShare: 1 });
    expect(r.contributions.batch).toBe(0);
  });
});

describe("routing", () => {
  it("sends the assumed easy share to the cheapest efficient model and keeps the rest", () => {
    const r = run({ modelId: "t/big", quality: "frontier" });
    // chat easy share 0.5, halved for frontier = 0.25
    expect(r.routedShare).toBeCloseTo(0.25, 9);
    expect(r.routeTo?.id).toBe("t/small");
    expect(r.contributions.routing).toBeGreaterThan(0);
  });
});

describe("levers are not double-counted", () => {
  const stacked: Partial<WorkloadLine> = {
    modelId: "t/big", quality: "good_enough", repeatedPrefixShare: 0.6, batchableShare: 0.4,
  };

  it("the five levers add up exactly to the total saving", () => {
    const r = run(stacked);
    const sum = Object.values(r.contributions).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(r.steps.current - r.steps.afterMeterline, 6);
    expect(r.totalSavings).toBeCloseTo(sum, 6);
  });

  it("prices caching on the recommended model, not on the one it replaces", () => {
    const r = runNoRouting(stacked);
    expect(r.recommended.id).not.toBe("t/big");
    // What caching would have "saved" had we stayed on the big model:
    const onBig = runNoRouting({ ...stacked, quality: "frontier" }); // forced to stay on big
    expect(r.contributions.caching).toBeLessThan(onBig.contributions.caching);
    // And our figure matches a hand calculation on the recommended model's own prices.
    const prefix = 600, rest = 400;
    const m = r.recommended;
    const perReq = rest * m.input + prefix * (CACHE_HIT_RATE * (m.cachedRead as number) + (1 - CACHE_HIT_RATE) * (m.cacheWrite ?? m.input));
    const noCache = 100_000 * (1_000 * m.input + 200 * m.output) / 1e6;
    const withCache = 100_000 * (perReq + 200 * m.output) / 1e6;
    expect(r.contributions.caching).toBeCloseTo(noCache - withCache, 4);
  });

  it("applies Meterline's 20% to the cost after the other levers, not to today's bill", () => {
    const r = run(stacked);
    expect(r.contributions.meterline).toBeCloseTo(r.steps.afterBatch * METERLINE_DISCOUNT, 6);
    expect(r.contributions.meterline).toBeLessThan(r.steps.current * METERLINE_DISCOUNT);
  });
});

describe("honesty about efficient setups", () => {
  it("reports no self-serve savings when the cheapest model is already in use", () => {
    const r = run({ modelId: "t/small", quality: "cheapest" });
    expect(r.recommended.id).toBe("t/small");
    expect(r.selfServeSavings).toBeCloseTo(0, 9);
    expect(r.reason).toMatch(/already a cost-efficient/);
  });

  it("does not switch models for a saving below the switch margin", () => {
    const nearly: ModelInfo = { ...mid, id: "t/nearly", input: 9.8, output: 29.4, cachedRead: undefined, batch: undefined };
    const r = analyzeLine({ ...base, quality: "good_enough" }, { catalog: [big, nearly], tiers: { "t/big": { chat: 1 }, "t/nearly": { chat: 2 } } });
    expect(r.recommended.id).toBe("t/big");
  });
});

describe("workload totals and input checks", () => {
  it("sums lines and annualises the saving", () => {
    const w = analyzeWorkload([{ ...base, id: "a" }, { ...base, id: "b", requestsPerMonth: 50_000 }], { catalog, tiers });
    expect(w.currentMonthly).toBeCloseTo(2400, 6);
    expect(w.totalSavingsAnnual).toBeCloseTo(w.totalSavingsMonthly * 12, 6);
    expect(w.currentMonthly - w.optimisedWithMeterlineMonthly).toBeCloseTo(w.totalSavingsMonthly, 6);
  });

  it("rejects impossible inputs", () => {
    expect(() => run({ requestsPerMonth: -1 })).toThrow(RangeError);
    expect(() => run({ batchableShare: 1.5 })).toThrow(RangeError);
  });
});

describe("real catalog integrity", () => {
  it("covers six providers and every model has a positive price and a tier row", () => {
    expect(new Set(MODELS.map((m) => m.provider)).size).toBe(6);
    for (const m of MODELS) {
      expect(m.input).toBeGreaterThan(0);
      expect(m.output).toBeGreaterThan(0);
      expect(TIERS[m.id], `${m.id} has no tier row`).toBeDefined();
      if (m.cachedRead !== undefined) expect(m.cachedRead).toBeLessThan(m.input);
    }
    expect(Object.keys(TIERS).sort()).toEqual(MODELS.map((m) => m.id).sort());
  });

  it("never recommends a retired model, but still prices one for people who use it", () => {
    const retired = MODELS.filter((m) => m.retired);
    expect(retired.length).toBeGreaterThan(0);
    for (const task of TASK_TYPES) {
      for (const quality of ["frontier", "good_enough", "cheapest"] as const) {
        for (const m of MODELS) {
          const r = analyzeLine({ id: "x", modelId: m.id, requestsPerMonth: 1000, inputTokens: 2000, outputTokens: 400, task, quality, repeatedPrefixShare: 0, batchableShare: 0 });
          expect(r.steps.current).toBeGreaterThan(0);
          expect(r.reason.includes("being retired")).toBe(Boolean(m.retired) && !r.changedModel);
          for (const shown of [r.recommended, r.routeTo, ...r.options.map((o) => o.model)]) {
            if (shown && shown.id !== m.id) expect(shown.retired, `${shown.id} shown for ${m.id}`).toBeUndefined();
          }
        }
      }
    }
  });

  it("produces a sensible result for the sample workload from the brief", () => {
    const w = analyzeWorkload([
      { id: "bot", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000, inputTokens: 3_000, outputTokens: 400, task: "chat", quality: "good_enough", repeatedPrefixShare: 0.7, batchableShare: 0 },
      { id: "tags", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 200_000 * 30, inputTokens: 500, outputTokens: 20, task: "classification", quality: "cheapest", repeatedPrefixShare: 0.3, batchableShare: 1 },
    ]);
    expect(w.selfServeSavingsMonthly).toBeGreaterThan(0);
    expect(w.selfServeSavingsMonthly).toBeLessThan(w.currentMonthly);
    for (const t of TASK_TYPES) expect(typeof t).toBe("string");
  });
});