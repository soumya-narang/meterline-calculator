import { describe, expect, it } from "vitest";
import { MIN_ACTION_USD, rankActions, tradeoff } from "./advice";
import { analyzeLine, analyzeWorkload, type WorkloadLine } from "./engine";

const chat: WorkloadLine = {
  id: "chat", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000, inputTokens: 3000, outputTokens: 300,
  task: "chat", quality: "good_enough", repeatedPrefixShare: 0.7, batchableShare: 0,
};
const tagging: WorkloadLine = { ...chat, id: "tag", requestsPerMonth: 6_000_000, inputTokens: 400, outputTokens: 20, task: "classification", batchableShare: 1 };

describe("ranked list of changes", () => {
  const result = analyzeWorkload([chat, tagging]);
  const actions = rankActions(result.lines);

  it("puts the biggest saving first and drops trivial ones", () => {
    const savings = actions.map((a) => a.monthlySaving);
    expect(savings).toEqual([...savings].sort((a, b) => b - a));
    expect(Math.min(...savings)).toBeGreaterThanOrEqual(MIN_ACTION_USD);
  });

  it("adds up to the self-serve saving, so the list never promises more than the headline", () => {
    const total = actions.reduce((sum, a) => sum + a.monthlySaving, 0);
    expect(total).toBeLessThanOrEqual(result.selfServeSavingsMonthly + 1e-6);
    expect(result.selfServeSavingsMonthly - total).toBeLessThan(8 * MIN_ACTION_USD);
  });
});

describe("trade-off sentences", () => {
  it("warns when an option is in a lower quality tier than today's model", () => {
    const r = analyzeLine(chat);
    const lower = r.options.find((o) => o.tier !== undefined && o.tier > (r.currentTier ?? 9));
    expect(lower).toBeDefined();
    expect(tradeoff(lower!, r)).toMatch(/lower quality tier/);
  });

  it("says staying put needs no migration", () => {
    const r = analyzeLine(chat);
    expect(tradeoff({ model: r.current, tier: r.currentTier, monthlyCost: 1, isCurrent: true }, r)).toMatch(/No migration/);
  });
});
