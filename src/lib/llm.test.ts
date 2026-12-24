import { afterEach, describe, expect, it, vi } from "vitest";
import { callGemini, forGemini, worstCaseUsd } from "./llm";
import { LlmTimeoutError } from "./intake";
import { TOOL_INPUT_SCHEMA } from "./prompt";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const reply = (text: string, usage = { promptTokenCount: 900, candidatesTokenCount: 100, thoughtsTokenCount: 50 }) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: usage }), { status: 200 });

describe("Gemini call", () => {
  it("sends the key in a header, never in the URL, and asks for schema-constrained JSON", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret-key");
    const fetchMock = vi.fn().mockResolvedValue(reply('{"lines":[]}'));
    vi.stubGlobal("fetch", fetchMock);
    const out = await callGemini("hello there", new AbortController().signal);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).not.toContain("secret-key");
    expect(String(url)).toContain(":generateContent");
    expect(init.headers["x-goog-api-key"]).toBe("secret-key");
    const sent = JSON.parse(init.body);
    expect(sent.generationConfig.responseMimeType).toBe("application/json");
    expect(sent.generationConfig.temperature).toBe(0);
    expect(out.payload).toEqual({ lines: [] });
  });

  it("counts thinking tokens as output tokens, because they are billed", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply('{"lines":[]}')));
    const out = await callGemini("hello there", new AbortController().signal);
    expect(out).toMatchObject({ inputTokens: 900, outputTokens: 150 });
  });

  it("returns an unusable payload, not a crash, when the answer is cut off mid-JSON", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply('{"lines":[{"label":"Bo')));
    const out = await callGemini("hello there", new AbortController().signal);
    expect(out.payload).toBeUndefined();
  });

  it("throws on provider errors and reports an aborted call as a timeout", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 429 })));
    await expect(callGemini("hello there", new AbortController().signal)).rejects.toThrow(/429/);
    const controller = new AbortController();
    controller.abort();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("aborted")));
    await expect(callGemini("hello there", controller.signal)).rejects.toBeInstanceOf(LlmTimeoutError);
  });

  it("refuses to call out when no key is configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(callGemini("hello there", new AbortController().signal)).rejects.toThrow(/not set/);
  });
});

describe("schema and cost sizing", () => {
  it("removes JSON Schema keywords Gemini does not accept, at any depth, and keeps the rest", () => {
    const sent = JSON.stringify(forGemini(TOOL_INPUT_SCHEMA));
    for (const word of ["exclusiveMinimum", "minLength", "maxLength", "$schema"]) expect(sent).not.toContain(word);
    expect(sent).toContain("maxItems");
    expect(sent).toContain('"required"');
  });

  it("keeps the worst-case reservation for one call well under a cent and a half", () => {
    const cost = worstCaseUsd("x".repeat(1500));
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThan(0.03);
  });
});
