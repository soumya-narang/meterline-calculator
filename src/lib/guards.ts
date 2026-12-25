import { databaseReady, reserveSpend, settleSpend, takeHit } from "./db";

/**
 * Abuse protection for the LLM endpoint: a per-visitor rate limit and a hard daily spend cap.
 *
 * On serverless hosting many copies of this code run at once, so counters kept in memory would
 * each allow the full budget. The real counters live in the database, where every copy sees the
 * same number (supabase/limits-and-leads.sql). The in-memory version is for tests and for running
 * locally without a database.
 */

export interface GuardConfig {
  /** Requests allowed per visitor in each window. */
  maxPerWindow: number;
  windowMs: number;
  /** Hard cap on LLM spend per UTC day, in US dollars. */
  dailyBudgetUsd: number;
}

export type RateResult = { ok: true } | { ok: false; retryAfterSec: number };

/** Money set aside for one call, and the UTC day it was counted on. */
export interface Reservation {
  day: string;
  usd: number;
}

export interface Guards {
  checkRate(ip: string): Promise<RateResult>;
  /** Set aside the worst-case cost of one call. Returns null if that would break the daily cap. */
  reserve(estimatedUsd: number): Promise<Reservation | null>;
  /** Replace a reservation with the real cost once it is known. */
  settle(reservation: Reservation, actualUsd: number): Promise<void>;
}

export function createDatabaseGuards(config: GuardConfig): Guards {
  return {
    async checkRate(ip) {
      const retryAfterSec = await takeHit("intake", ip, config.maxPerWindow, config.windowMs / 1000);
      return retryAfterSec === 0 ? { ok: true } : { ok: false, retryAfterSec };
    },
    async reserve(usd) {
      const day = await reserveSpend(usd, config.dailyBudgetUsd);
      return day === null ? null : { day, usd };
    },
    settle: ({ day, usd }, actualUsd) => settleSpend(day, usd, actualUsd),
  };
}

export function createMemoryGuards(config: GuardConfig, now: () => number = Date.now): Guards {
  const hits = new Map<string, number[]>();
  const spent = new Map<string, number>();
  const spentOn = (day: string) => spent.get(day) ?? 0;

  return {
    async checkRate(ip) {
      const t = now();
      const recent = (hits.get(ip) ?? []).filter((h) => t - h < config.windowMs);
      if (recent.length >= config.maxPerWindow) {
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil((recent[0] + config.windowMs - t) / 1000)) };
      }
      hits.set(ip, [...recent, t]);
      return { ok: true };
    },
    async reserve(usd) {
      const day = new Date(now()).toISOString().slice(0, 10);
      if (spentOn(day) + usd > config.dailyBudgetUsd) return null;
      spent.set(day, spentOn(day) + usd);
      return { day, usd };
    },
    async settle({ day, usd }, actualUsd) {
      spent.set(day, Math.max(0, spentOn(day) - usd + actualUsd));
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

/**
 * The guards to use here, or null if there are none we can trust. In production that means the
 * database: without it the spend cap would not hold, so the AI helper stays off instead.
 */
export function guardsFromEnv(env: Record<string, string | undefined>): Guards | null {
  const config = guardConfigFromEnv(env);
  if (databaseReady()) return createDatabaseGuards(config);
  return env.NODE_ENV === "production" ? null : createMemoryGuards(config);
}
