import { randomUUID } from "node:crypto";
import { createGuards, guardConfigFromEnv } from "@/lib/guards";
import { runIntake } from "@/lib/intake";
import { callAnthropic, actualUsd, worstCaseUsd } from "@/lib/llm";
import { FAILURE_MESSAGES, MAX_INPUT_CHARS } from "@/lib/intake-shared";

// One set of counters per server instance. See the limitation note in src/lib/guards.ts.
const guards = createGuards(guardConfigFromEnv(process.env));

const STATUS = {
  disabled: 503,
  too_short: 400,
  too_long: 413,
  rate_limited: 429,
  budget_exhausted: 503,
  timeout: 504,
  llm_failed: 502,
  invalid_output: 502,
  no_workload: 422,
} as const;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return request.headers.get("x-real-ip") ?? forwarded ?? "unknown";
}

export async function POST(request: Request) {
  // Refuse oversized bodies before parsing them.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_INPUT_CHARS * 4 + 200) {
    return Response.json({ ok: false, code: "too_long", message: FAILURE_MESSAGES.too_long }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, code: "too_short", message: FAILURE_MESSAGES.too_short }, { status: 400 });
  }
  const text = typeof body === "object" && body !== null ? (body as { text?: unknown }).text : undefined;

  const outcome = await runIntake(text, clientIp(request), {
    callLlm: callAnthropic,
    guards,
    enabled: process.env.INTAKE_ENABLED !== "false" && Boolean(process.env.ANTHROPIC_API_KEY),
    worstCaseUsd,
    actualUsd,
    makeId: () => randomUUID().slice(0, 8),
    timeoutMs: 20_000,
  });

  if (outcome.ok) return Response.json(outcome);
  const headers: HeadersInit = outcome.retryAfterSec ? { "retry-after": String(outcome.retryAfterSec) } : {};
  return Response.json({ ok: false, code: outcome.code, message: outcome.message }, { status: STATUS[outcome.code], headers });
}
