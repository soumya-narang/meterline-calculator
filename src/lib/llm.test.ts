import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmTimeoutError } from "./intake";
import { actualUsd, callGemini, DEFAULT_INTAKE_MODEL, intakeModel, worstCaseUsd } from "./llm";
import { MAX_INPUT_CHARS } from "./intake-shared";
import { OUTPUT_SCHEMA } from "./prompt";

const signal = () => new AbortController().signal;

function reply(parts: object[], usageMetadata: object = {}) {
  return Response.json({ candidates: [{ content: { parts } }], usageMetadata });
}

describe("callGemini", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("INTAKE_MODEL", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends the key in a header, never in the URL, and asks for JSON", async () => {
    fetchMock.mockResolvedValue(reply([{ text: '{"lines":[]}' }]));
    await callGemini("hello", signal());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).not.toContain("test-key");
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body).generationConfig.responseFormat.text.mimeType).toBe("APPLICATION_JSON");
  });

  it("returns the parsed answer, skips thoughts and counts thinking tokens as output", async () => {
    fetchMock.mockResolvedValue(
      reply([{ text: "let me think", thought: true }, { text: '{"lines":[]}' }], {
        promptTokenCount: 900,
        candidatesTokenCount: 100,
        thoughtsTokenCount: 50,
      }),
    );
    expect(await callGemini("hello", signal())).toEqual({ payload: { lines: [] }, inputTokens: 900, outputTokens: 150 });
  });

  it("returns an undefined payload when the answer is cut off or missing", async () => {
    fetchMock.mockResolvedValueOnce(reply([{ text: '{"lines":[' }]));
    expect((await callGemini("hello", signal())).payload).toBeUndefined();
    fetchMock.mockResolvedValueOnce(Response.json({}));
    expect((await callGemini("hello", signal())).payload).toBeUndefined();
  });

  it("throws on an HTTP error, such as the free tier's 429", async () => {
    fetchMock.mockResolvedValue(new Response("quota", { status: 429 }));
    await expect(callGemini("hello", signal())).rejects.toThrow("HTTP 429");
  });

  it("reports an aborted call as a timeout", async () => {
    const controller = new AbortController();
    controller.abort();
    fetchMock.mockRejectedValue(new Error("aborted"));
    await expect(callGemini("hello", controller.signal)).rejects.toBeInstanceOf(LlmTimeoutError);
  });
});

describe("intake model and cost", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("ignores a model whose price we do not know, so the spend cap stays correct", () => {
    vi.stubEnv("INTAKE_MODEL", "some-expensive-model");
    expect(intakeModel()).toBe(DEFAULT_INTAKE_MODEL);
    vi.stubEnv("INTAKE_MODEL", "gemini-3.8-flash");
    expect(intakeModel()).toBe("gemini-3.8-flash");
    expect(actualUsd(1_000_000, 1_000_000)).toBeCloseTo(9);
  });

  it("keeps the worst case for the longest allowed input under two cents", () => {
    vi.stubEnv("INTAKE_MODEL", "");
    expect(worstCaseUsd("x".repeat(MAX_INPUT_CHARS))).toBeLessThan(0.02);
  });
});

describe("schema sent to Gemini", () => {
  it("leaves out the numeric and length limits that made Gemini reject it", () => {
    const text = JSON.stringify(OUTPUT_SCHEMA);
    for (const key of ["$schema", "minLength", "maxLength", "exclusiveMinimum", "minimum", "maximum", "minItems", "maxItems", "anyOf"]) {
      expect(text).not.toContain(`"${key}"`);
    }
  });
});
