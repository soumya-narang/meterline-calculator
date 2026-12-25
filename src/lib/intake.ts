import type { Guards, RateResult, Reservation } from "./guards";
import { extractionSchema, extractionToFormLines } from "./schema";
import {
  FAILURE_MESSAGES,
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
  type IntakeFailure,
  type IntakeResponse,
} from "./intake-shared";

/** What the LLM call hands back: the structured payload (unchecked) and the tokens it used. */
export interface LlmResult {
  payload: unknown;
  inputTokens: number;
  outputTokens: number;
}

export class LlmTimeoutError extends Error {}

export interface IntakeDeps {
  callLlm: (text: string, signal: AbortSignal) => Promise<LlmResult>;
  guards: Guards;
  enabled: boolean;
  /** Worst-case dollars one call can cost, set aside before calling. */
  worstCaseUsd: (text: string) => number;
  /** Real dollars for a finished call. */
  actualUsd: (inputTokens: number, outputTokens: number) => number;
  makeId: () => string;
  timeoutMs: number;
}

function fail(code: IntakeFailure, extra?: object): IntakeResponse & { retryAfterSec?: number } {
  return { ok: false, code, message: FAILURE_MESSAGES[code], ...extra };
}

/**
 * The whole intake pipeline, with every outside dependency injected so it can be tested
 * without a network. Order matters: cheap checks first, money only after they pass.
 */
export async function runIntake(
  rawText: unknown,
  ip: string,
  deps: IntakeDeps,
): Promise<IntakeResponse & { retryAfterSec?: number }> {
  if (!deps.enabled) return fail("disabled");

  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (text.length < MIN_INPUT_CHARS) return fail("too_short");
  if (text.length > MAX_INPUT_CHARS) return fail("too_long");

  let rate: RateResult;
  let reservation: Reservation | null;
  try {
    rate = await deps.guards.checkRate(ip);
    if (!rate.ok) return fail("rate_limited", { retryAfterSec: rate.retryAfterSec });
    reservation = await deps.guards.reserve(deps.worstCaseUsd(text));
  } catch (err) {
    // If we cannot count the money, we do not spend it.
    console.error("Checking the intake limits failed:", err);
    return fail("llm_failed");
  }
  if (!reservation) return fail("budget_exhausted");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs);
  let result: LlmResult;
  try {
    result = await deps.callLlm(text, controller.signal);
  } catch (err) {
    // The reservation stays counted: a failed or aborted call may still have been billed.
    const timedOut = controller.signal.aborted || err instanceof LlmTimeoutError;
    return fail(timedOut ? "timeout" : "llm_failed");
  } finally {
    clearTimeout(timer);
  }

  try {
    await deps.guards.settle(reservation, deps.actualUsd(result.inputTokens, result.outputTokens));
  } catch (err) {
    // The larger reserved amount stays counted, which is the safe side. The visitor still gets an answer.
    console.error("Settling the LLM cost failed:", err);
  }

  const parsed = extractionSchema.safeParse(result.payload);
  if (!parsed.success) return fail("invalid_output");
  if (parsed.data.lines.length === 0) return fail("no_workload");

  return { ok: true, lines: extractionToFormLines(parsed.data, deps.makeId, text) };
}
