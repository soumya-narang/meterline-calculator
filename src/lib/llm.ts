import { LlmTimeoutError, type LlmResult } from "./intake";
import { MAX_OUTPUT_TOKENS, OUTPUT_SCHEMA, SYSTEM_PROMPT, userMessage } from "./prompt";

/**
 * The only file that talks to an LLM provider, and the only one that reads the API key.
 * It runs on the server (route handler); the key never reaches the browser bundle.
 * To switch provider, replace this file: nothing else depends on it.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
export const DEFAULT_INTAKE_MODEL = "gemini-3.5-flash-lite";

interface TokenPrice {
  inputPerMTok: number;
  outputPerMTok: number;
}

/**
 * Models the intake may use, with paid-tier list prices per 1M tokens (see PRICING_SOURCES.md).
 * The free tier bills nothing, but the spend cap counts every call at the paid price, so it still
 * holds if billing is ever switched on. The two Flash models use their higher rates from 2027-01-01.
 */
export const INTAKE_MODELS: Record<string, TokenPrice> = {
  "gemini-3.5-flash-lite": { inputPerMTok: 0.3, outputPerMTok: 2.5 },
  "gemini-3.6-flash": { inputPerMTok: 1.5, outputPerMTok: 7.5 },
  "gemini-3.8-flash": { inputPerMTok: 1.5, outputPerMTok: 7.5 },
};

/** INTAKE_MODEL if we know its price, otherwise the default: the cap cannot count an unknown price. */
export function intakeModel(): string {
  const wanted = process.env.INTAKE_MODEL;
  return wanted && Object.hasOwn(INTAKE_MODELS, wanted) ? wanted : DEFAULT_INTAKE_MODEL;
}

/** Rough characters-per-token for English; deliberately pessimistic so reservations err high. */
const CHARS_PER_TOKEN = 3;

export function worstCaseUsd(text: string): number {
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + JSON.stringify(OUTPUT_SCHEMA).length + text.length) / CHARS_PER_TOKEN) + 200;
  return actualUsd(inputTokens, MAX_OUTPUT_TOKENS);
}

export function actualUsd(inputTokens: number, outputTokens: number): number {
  const price = INTAKE_MODELS[intakeModel()];
  return (inputTokens * price.inputPerMTok + outputTokens * price.outputPerMTok) / 1_000_000;
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
}

/** Text that is not JSON (cut off, blocked or empty) becomes undefined, which fails validation later. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function callGemini(text: string, signal: AbortSignal): Promise<LlmResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  let response: Response;
  let body: GeminiResponse;
  try {
    response = await fetch(`${API_BASE}/${intakeModel()}:generateContent`, {
      method: "POST",
      signal,
      // The key goes in a header, never in the URL, so it cannot end up in request logs.
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: userMessage(text) }] }],
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          thinkingConfig: { thinkingLevel: "LOW" },
          responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: OUTPUT_SCHEMA } },
        },
      }),
    });
    if (!response.ok) {
      // Google's error text says what was wrong with the request. Log it on the server only.
      console.error(`Gemini HTTP ${response.status}: ${(await response.text()).slice(0, 500)}`);
      throw new Error(`LLM provider returned HTTP ${response.status}`);
    }
    body = (await response.json()) as GeminiResponse;
  } catch (err) {
    if (signal.aborted) throw new LlmTimeoutError("LLM call timed out");
    throw err;
  }

  const parts = body.candidates?.[0]?.content?.parts ?? [];
  const answer = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  const usage = body.usageMetadata;
  return {
    // Unchecked on purpose: runIntake validates it against the schema.
    payload: parseJson(answer),
    inputTokens: usage?.promptTokenCount ?? 0,
    // Thinking tokens are billed as output, so they count towards the cap.
    outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0),
  };
}
