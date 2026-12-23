import { describe, expect, it } from "vitest";
import { createGuards, guardConfigFromEnv } from "./guards";

function clock(start = Date.parse("2026-12-23T10:00:00Z")) {
  const c = { t: start };
  return { c, now: () => c.t };
}

describe("rate limit", () => {
  it("allows the limit, blocks the next call, and frees up after the window", () => {
    const { c, now } = clock();
    const g = createGuards({ maxPerWindow: 2, windowMs: 1000, dailyBudgetUsd: 1, now });
    expect(g.checkRate("a").ok).toBe(true);
    expect(g.checkRate("a").ok).toBe(true);
    const blocked = g.checkRate("a");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfterSec).toBe(1);
    c.t += 1001;
    expect(g.checkRate("a").ok).toBe(true);
  });
});

describe("daily budget", () => {
  it("refuses a reservation that would pass the cap, and counts actual cost after settling", () => {
    const { now } = clock();
    const g = createGuards({ maxPerWindow: 9, windowMs: 1000, dailyBudgetUsd: 1, now });
    expect(g.reserve(0.7)).toBe(true);
    expect(g.reserve(0.7)).toBe(false);
    g.settle(0.7, 0.1); // the call turned out cheap
    expect(g.spentToday()).toBeCloseTo(0.1, 9);
    expect(g.reserve(0.7)).toBe(true);
  });

  it("starts again at zero on the next UTC day", () => {
    const { c, now } = clock(Date.parse("2026-12-23T23:59:00Z"));
    const g = createGuards({ maxPerWindow: 9, windowMs: 1000, dailyBudgetUsd: 1, now });
    expect(g.reserve(1)).toBe(true);
    expect(g.reserve(0.1)).toBe(false);
    c.t += 2 * 60 * 1000;
    expect(g.reserve(0.1)).toBe(true);
  });

  it("never lets the configured cap exceed $5 a day, whatever the environment says", () => {
    expect(guardConfigFromEnv({ DAILY_LLM_BUDGET_USD: "500" }).dailyBudgetUsd).toBe(5);
    expect(guardConfigFromEnv({ DAILY_LLM_BUDGET_USD: "oops" }).dailyBudgetUsd).toBe(2);
    expect(guardConfigFromEnv({}).dailyBudgetUsd).toBe(2);
  });
});
