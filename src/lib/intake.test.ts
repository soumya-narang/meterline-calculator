import { describe, expect, it, vi } from "vitest";
import { createMemoryGuards } from "./guards";
import { LlmTimeoutError, runIntake, type IntakeDeps, type LlmResult } from "./intake";
import { MAX_INPUT_CHARS } from "./intake-shared";
import { extractionSchema, extractionToFormLines, loadState, EMPTY_STATE } from "./schema";

const goodLine = {
  label: "Support bot",
  model_id: "openai/gpt-6.3-astra",
  volume: { count: 40000, per: "month" },
  input_tokens: 3000,
  output_tokens: 300,
  task: "chat",
  quality: "good_enough",
  repeated_prefix_share: 0.7,
  batchable_share: 0,
  inferred_fields: ["inputTokens", "outputTokens", "quality"],
};
const goodPayload = { lines: [goodLine] };
const TEXT = "We run a support bot on GPT-4-class models, about 40k chats a month.";

function deps(over: Partial<IntakeDeps> = {}, payload: unknown = goodPayload): IntakeDeps {
  const result: LlmResult = { payload, inputTokens: 1000, outputTokens: 200 };
  return {
    callLlm: vi.fn().mockResolvedValue(result),
    guards: createMemoryGuards({ maxPerWindow: 3, windowMs: 60_000, dailyBudgetUsd: 1 }),
    enabled: true,
    worstCaseUsd: () => 0.001,
    actualUsd: () => 0.0002,
    makeId: () => "id1",
    timeoutMs: 1000,
    ...over,
  };
}

describe("validating LLM output", () => {
  it("accepts a well-formed extraction", () => {
    expect(extractionSchema.safeParse(goodPayload).success).toBe(true);
  });

  it.each([
    ["a share above 1", { ...goodLine, repeated_prefix_share: 1.4 }],
    ["a negative volume", { ...goodLine, volume: { count: -5, per: "month" } }],
    ["a volume as text", { ...goodLine, volume: { count: "40k", per: "month" } }],
    ["an unknown task", { ...goodLine, task: "poetry" }],
    ["zero input tokens", { ...goodLine, input_tokens: 0 }],
    ["an unknown inferred field name", { ...goodLine, inferred_fields: ["vibes"] }],
    ["an absurd token count", { ...goodLine, input_tokens: 50_000_000 }],
  ])("rejects %s", (_name, line) => {
    expect(extractionSchema.safeParse({ lines: [line] }).success).toBe(false);
  });

  it("rejects more than six lines and payloads that are not objects", () => {
    expect(extractionSchema.safeParse({ lines: Array(7).fill(goodLine) }).success).toBe(false);
    expect(extractionSchema.safeParse("not json").success).toBe(false);
    expect(extractionSchema.safeParse(undefined).success).toBe(false);
  });
});

describe("turning extraction into form lines", () => {
  const makeId = () => "x";
  const line = (over: object) => extractionSchema.parse({ lines: [{ ...goodLine, ...over }] });

  it("converts volume to a month in code, not in the model", () => {
    const daily = extractionToFormLines(line({ volume: { count: 200000, per: "day" } }), makeId, TEXT);
    expect(daily[0].requestsPerMonth).toBe(6_000_000);
    const yearly = extractionToFormLines(line({ volume: { count: 120000, per: "year" } }), makeId, TEXT);
    expect(yearly[0].requestsPerMonth).toBe(10_000);
  });

  it("blanks a model id that is not in our catalog and marks it as needing a choice", () => {
    const [l] = extractionToFormLines(line({ model_id: "openai/gpt-4-turbo", inferred_fields: [] }), makeId, TEXT);
    expect(l.modelId).toBe("");
    expect(l.inferred).toContain("modelId");
  });

  it("keeps the model id and the inferred flags when the model is known", () => {
    const [l] = extractionToFormLines(line({}), makeId, TEXT);
    expect(l.modelId).toBe("openai/gpt-6.3-astra");
    expect(l.inferred).toEqual(expect.arrayContaining(["inputTokens", "outputTokens", "quality"]));
  });
});

describe("runIntake: success and fallbacks", () => {
  it("returns validated form lines on success", async () => {
    const out = await runIntake(TEXT, "1.1.1.1", deps());
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.lines[0].requestsPerMonth).toBe(40000);
  });

  it("falls back to the manual form when the model returns invalid data", async () => {
    const out = await runIntake(TEXT, "1.1.1.1", deps({}, { lines: [{ ...goodLine, batchable_share: 9 }] }));
    expect(out).toMatchObject({ ok: false, code: "invalid_output" });
    if (!out.ok) expect(out.message).toMatch(/form below/);
  });

  it("falls back when the provider call throws", async () => {
    const out = await runIntake(TEXT, "1.1.1.1", deps({ callLlm: vi.fn().mockRejectedValue(new Error("500")) }));
    expect(out).toMatchObject({ ok: false, code: "llm_failed" });
  });

  it("reports a timeout when the call is aborted", async () => {
    const callLlm = vi.fn().mockRejectedValue(new LlmTimeoutError("slow"));
    const out = await runIntake(TEXT, "1.1.1.1", deps({ callLlm }));
    expect(out).toMatchObject({ ok: false, code: "timeout" });
  });

  it("aborts a call that outlives the timeout", async () => {
    const callLlm = (_t: string, signal: AbortSignal) =>
      new Promise<LlmResult>((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted"))));
    const out = await runIntake(TEXT, "1.1.1.1", deps({ callLlm, timeoutMs: 20 }));
    expect(out).toMatchObject({ ok: false, code: "timeout" });
  });

  it("says so when the text contains no workload", async () => {
    const out = await runIntake(TEXT, "1.1.1.1", deps({}, { lines: [] }));
    expect(out).toMatchObject({ ok: false, code: "no_workload" });
  });
});

describe("runIntake: guards run before any money is spent", () => {
  it("rejects too-short and too-long input without calling the LLM", async () => {
    const d = deps();
    expect(await runIntake("hi", "1.1.1.1", d)).toMatchObject({ code: "too_short" });
    expect(await runIntake("x".repeat(MAX_INPUT_CHARS + 1), "1.1.1.1", d)).toMatchObject({ code: "too_long" });
    expect(await runIntake(undefined, "1.1.1.1", d)).toMatchObject({ code: "too_short" });
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("rate limits per IP but not across IPs", async () => {
    const d = deps();
    for (let i = 0; i < 3; i++) expect((await runIntake(TEXT, "1.1.1.1", d)).ok).toBe(true);
    expect(await runIntake(TEXT, "1.1.1.1", d)).toMatchObject({ ok: false, code: "rate_limited" });
    expect((await runIntake(TEXT, "2.2.2.2", d)).ok).toBe(true);
  });

  it("stops at the daily budget and never calls the LLM once it is spent", async () => {
    const d = deps({ worstCaseUsd: () => 0.6, actualUsd: () => 0.6 });
    expect((await runIntake(TEXT, "1.1.1.1", d)).ok).toBe(true);
    const out = await runIntake(TEXT, "2.2.2.2", d);
    expect(out).toMatchObject({ ok: false, code: "budget_exhausted" });
    expect(d.callLlm).toHaveBeenCalledTimes(1);
  });

  it("does not call the LLM when the limits cannot be checked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = { ...createMemoryGuards({ maxPerWindow: 3, windowMs: 60_000, dailyBudgetUsd: 1 }), reserve: vi.fn().mockRejectedValue(new Error("database down")) };
    const d = deps({ guards: broken });
    expect(await runIntake(TEXT, "1.1.1.1", d)).toMatchObject({ ok: false, code: "llm_failed" });
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("is off when disabled", async () => {
    const d = deps({ enabled: false });
    expect(await runIntake(TEXT, "1.1.1.1", d)).toMatchObject({ code: "disabled" });
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("keeps the reservation when the call fails, because it may have been billed", async () => {
    const d = deps({ callLlm: vi.fn().mockRejectedValue(new Error("boom")), worstCaseUsd: () => 0.4 });
    await runIntake(TEXT, "1.1.1.1", d);
    expect(await d.guards.reserve(0.7)).toBeNull(); // $0.40 of the $1 is still counted
    expect(await d.guards.reserve(0.6)).not.toBeNull();
  });
});

describe("saved form state", () => {
  it("falls back to an empty form for missing, broken or outdated storage", () => {
    expect(loadState(null)).toEqual(EMPTY_STATE);
    expect(loadState("{not json")).toEqual(EMPTY_STATE);
    expect(loadState(JSON.stringify({ v: 2, description: "", lines: [] }))).toEqual(EMPTY_STATE);
    expect(loadState(JSON.stringify({ v: 1, description: "", lines: [{ id: "a" }] }))).toEqual(EMPTY_STATE);
  });

  it("restores a valid saved state exactly", () => {
    const saved = {
      v: 1,
      description: "my bot",
      lines: extractionToFormLines(extractionSchema.parse(goodPayload), () => "a1", TEXT),
    };
    expect(loadState(JSON.stringify(saved))).toEqual(saved);
  });
});
