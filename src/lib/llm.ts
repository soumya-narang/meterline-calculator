import { LlmTimeoutError, type LlmResult } from "./intake";
import { MAX_OUTPUT_TOKENS, SYSTEM_PROMPT, TOOL_INPUT_SCHEMA, TOOL_NAME, userMessage } from "./prompt";

/**
 * The only file that talks to an LLM provider, and the only one that reads the API key.
 * It runs on the server (route handler); the key never reaches the browser bundle.
 * To switch provider, replace this file: nothing else depends on it.
 */

const API_URL = "https://api.anthropic.com/v1/messages";
export const DEFAULT_INTAKE_MODEL = "claude-haiku-5-5";

/** Claude Haiku 5.5 list prices, per 1M tokens (see PRICING_SOURCES.md). Used for the spend cap. */
export const INTAKE_PRICE = { inputPerMTok: 0.1, outputPerMTok: 0.5 };

/** Rough characters-per-token for English; deliberately pessimistic so reservations err high. */
const CHARS_PER_TOKEN = 3;

export function worstCaseUsd(text: string): number {
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + JSON.stringify(TOOL_INPUT_SCHEMA).length + text.length) / CHARS_PER_TOKEN) + 200;
  return actualUsd(inputTokens, MAX_OUTPUT_TOKENS);
}

export function actualUsd(inputTokens: number, outputTokens: number): number {
  return (inputTokens * INTAKE_PRICE.inputPerMTok + outputTokens * INTAKE_PRICE.outputPerMTok) / 1_000_000;
}

interface AnthropicResponse {
  content?: Array<{ type: string; input?: unknown }>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

export async function callAnthropic(text: string, signal: AbortSignal): Promise<LlmResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");

  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: "POST",
      signal,
      headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.INTAKE_MODEL || DEFAULT_INTAKE_MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0,
        system: SYSTEM_PROMPT,
        tools: [{ name: TOOL_NAME, description: "Submit the extracted workload lines.", input_schema: TOOL_INPUT_SCHEMA }],
        tool_choice: { type: "tool", name: TOOL_NAME },
        messages: [{ role: "user", content: userMessage(text) }],
      }),
    });
  } catch (err) {
    if (signal.aborted) throw new LlmTimeoutError("LLM call timed out");
    throw err;
  }

  if (!response.ok) throw new Error(`LLM provider returned HTTP ${response.status}`);
  const body = (await response.json()) as AnthropicResponse;
  const toolUse = body.content?.find((block) => block.type === "tool_use");
  return {
    // Unchecked on purpose: runIntake validates it against the schema.
    payload: toolUse?.input,
    inputTokens: body.usage?.input_tokens ?? 0,
    outputTokens: body.usage?.output_tokens ?? 0,
  };
}
