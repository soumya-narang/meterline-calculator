/**
 * Abuse protection for the LLM endpoint: a per-IP rate limit and a hard daily spend cap.
 *
 * LIMITATION (documented in ARCHITECTURE.md): this store lives in one server instance's memory.
 * On serverless hosting each instance has its own counters, and a cold start resets them. That is
 * why the real backstop is a spend limit set in the LLM provider's own console, and why the
 * counters move to the database on Day 5. The code below is written against `Guards` so the
 * storage can change without touching the endpoint.
 */

export interface GuardConfig {
  /** Requests allowed per IP in each window. */
  maxPerWindow: number;
  windowMs: number;
  /** Hard cap on LLM spend per UTC day, in US dollars. */
  dailyBudgetUsd: number;
  now?: () => number;
}

export type RateResult = { ok: true } | { ok: false; retryAfterSec: number };

export interface Guards {
  checkRate(ip: string): RateResult;
  /** Set aside the worst-case cost of one call. Returns false if that would break the daily cap. */
  reserve(estimatedUsd: number): boolean;
  /** Replace a reservation with the real cost once it is known. */
  settle(reservedUsd: number, actualUsd: number): void;
  /** Dollars counted against today's cap so far (for tests and logs). */
  spentToday(): number;
}

export function createGuards(config: GuardConfig): Guards {
  const now = config.now ?? Date.now;
  const hits = new Map<string, number[]>();
  let day = "";
  let spent = 0;

  const rollDay = () => {
    const today = new Date(now()).toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      spent = 0;
    }
  };

  return {
    checkRate(ip) {
      const t = now();
      const recent = (hits.get(ip) ?? []).filter((h) => t - h < config.windowMs);
      if (recent.length >= config.maxPerWindow) {
        hits.set(ip, recent);
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil((recent[0] + config.windowMs - t) / 1000)) };
      }
      recent.push(t);
      hits.set(ip, recent);
      // Keep memory bounded: drop expired entries once the table gets large.
      if (hits.size > 5000) {
        for (const [key, times] of hits) {
          if (times.every((h) => t - h >= config.windowMs)) hits.delete(key);
        }
      }
      return { ok: true };
    },
    reserve(estimatedUsd) {
      rollDay();
      if (spent + estimatedUsd > config.dailyBudgetUsd) return false;
      spent += estimatedUsd;
      return true;
    },
    settle(reservedUsd, actualUsd) {
      rollDay();
      spent = Math.max(0, spent - reservedUsd + actualUsd);
    },
    spentToday() {
      rollDay();
      return spent;
    },
  };
}

/** Read limits from the environment. Defaults keep us well under the $5/day ceiling. */
export function guardConfigFromEnv(env: Record<string, string | undefined>): GuardConfig {
  const budget = Number(env.DAILY_LLM_BUDGET_USD);
  return {
    maxPerWindow: 8,
    windowMs: 60 * 60 * 1000,
    dailyBudgetUsd: Number.isFinite(budget) && budget > 0 ? Math.min(budget, 5) : 2,
  };
}
