import { afterEach, describe, expect, it, vi } from "vitest";
import { createDatabaseGuards, createMemoryGuards, guardConfigFromEnv, guardsFromEnv } from "./guards";

describe("limits kept in memory (tests and local runs)", () => {
  it("allows the limit, blocks the next call, and frees up after the window", async () => {
    let t = 0;
    const g = createMemoryGuards({ maxPerWindow: 2, windowMs: 1000, dailyBudgetUsd: 1 }, () => t);
    expect((await g.checkRate("a")).ok).toBe(true);
    expect((await g.checkRate("a")).ok).toBe(true);
    expect(await g.checkRate("a")).toEqual({ ok: false, retryAfterSec: 1 });
    t += 1001;
    expect((await g.checkRate("a")).ok).toBe(true);
  });

  it("refuses to pass the daily cap, counts real cost after settling, and resets the next UTC day", async () => {
    let t = Date.parse("2026-12-23T23:59:00Z");
    const g = createMemoryGuards({ maxPerWindow: 9, windowMs: 1000, dailyBudgetUsd: 1 }, () => t);
    const first = await g.reserve(0.7);
    expect(first).not.toBeNull();
    expect(await g.reserve(0.7)).toBeNull();
    await g.settle(first!, 0.1); // the call turned out cheap
    expect(await g.reserve(0.9)).not.toBeNull();
    expect(await g.reserve(0.1)).toBeNull();
    t += 2 * 60 * 1000;
    expect(await g.reserve(0.1)).not.toBeNull();
  });
});

describe("limits kept in the database (live site)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("asks the database, sends no readable IP address, and respects a refusal", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "k");
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json(120)).mockResolvedValueOnce(Response.json(null)).mockResolvedValueOnce(Response.json("2026-12-25"));
    vi.stubGlobal("fetch", fetchMock);
    const g = createDatabaseGuards({ maxPerWindow: 8, windowMs: 3_600_000, dailyBudgetUsd: 2 });
    expect(await g.checkRate("203.0.113.7")).toEqual({ ok: false, retryAfterSec: 120 });
    expect(fetchMock.mock.calls[0][1].body).not.toContain("203.0.113.7");
    expect(await g.reserve(0.01)).toBeNull();
    expect(await g.reserve(0.01)).toEqual({ day: "2026-12-25", usd: 0.01 });
  });

  it("switches the AI helper off in production if there is no database to count spending", () => {
    vi.stubEnv("SUPABASE_URL", "");
    expect(guardsFromEnv({ NODE_ENV: "production" })).toBeNull();
    expect(guardsFromEnv({ NODE_ENV: "development" })).not.toBeNull();
  });
});

describe("configured cap", () => {
  it("can never exceed $5 a day, whatever the environment says", () => {
    expect(guardConfigFromEnv({ DAILY_LLM_BUDGET_USD: "500" }).dailyBudgetUsd).toBe(5);
    expect(guardConfigFromEnv({ DAILY_LLM_BUDGET_USD: "oops" }).dailyBudgetUsd).toBe(2);
    expect(guardConfigFromEnv({}).dailyBudgetUsd).toBe(2);
  });
});
