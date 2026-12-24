import { LlmTimeoutError, type LlmResult } from "./intake";
import { MAX_OUTPUT_TOKENS, SYSTEM_PROMPT, TOOL_INPUT_SCHEMA, userMessage } from "./prompt";

/**
 * The only file that talks to an LLM provider, and the only one that reads the API key.
 * It runs on the server (route handler); the key never reaches the browser bundle.
 * To switch provider, replace this file: nothing else depends on it.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
export const DEFAULT_INTAKE_MODEL = "gemini-3.6-flash";

/**
 * Paid-tier list prices per 1M tokens, used only to size the spend cap (see PRICING_SOURCES.md).
 * These are the rates from 2027-01-01, the higher of the two, so the cap errs on the safe side.
 * On the free tier the real cost is zero; counting it at paid prices just makes the cap stricter.
 */
export const INTAKE_PRICE = { inputPerMTok: 1.5, outputPerMTok: 7.5 };

/** Rough characters-per-token for English; deliberately pessimistic so reservations err high. */
const CHARS_PER_TOKEN = 3;

export function worstCaseUsd(text: string): number {
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + JSON.stringify(TOOL_INPUT_SCHEMA).length + text.length) / CHARS_PER_TOKEN) + 200;
  return actualUsd(inputTokens, MAX_OUTPUT_TOKENS);
}

export function actualUsd(inputTokens: number, outputTokens: number): number {
  return (inputTokens * INTAKE_PRICE.inputPerMTok + outputTokens * INTAKE_PRICE.outputPerMTok) / 1_000_000;
}

/**
 * Gemini accepts a subset of JSON Schema. Our zod schema still enforces every one of these
 * limits after the call, so dropping them from what we send loses no safety.
 */
const UNSUPPORTED_KEYWORDS = new Set(["$schema", "exclusiveMinimum", "minLength", "maxLength"]);

export function forGemini(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(forGemini);
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node)
        .filter(([key]) => !UNSUPPORTED_KEYWORDS.has(key))
        .map(([key, value]) => [key, forGemini(value)]),
    );
  }
  return node;
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
}

export async function callGemini(text: string, signal: AbortSignal): Promise<LlmResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  const model = process.env.INTAKE_MODEL || DEFAULT_INTAKE_MODEL;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      signal,
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: userMessage(text) }] }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseJsonSchema: forGemini(TOOL_INPUT_SCHEMA),
        },
      }),
    });
  } catch (err) {
    if (signal.aborted) throw new LlmTimeoutError("LLM call timed out");
    throw err;
  }

  if (!response.ok) throw new Error(`LLM provider returned HTTP ${response.status}`);
  const body = (await response.json()) as GeminiResponse;
  const raw = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = undefined; // cut off or not JSON: runIntake rejects it as invalid output
  }
  const usage = body.usageMetadata;
  return {
    payload,
    inputTokens: usage?.promptTokenCount ?? 0,
    // "Thinking" tokens are billed as output, so they count towards the spend cap too.
    outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0),
  };
}
