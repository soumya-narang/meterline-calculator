/** Shared by the intake endpoint and the browser: limits, failure codes and the message for each. */

export const MIN_INPUT_CHARS = 15;
export const MAX_INPUT_CHARS = 1500;

export type IntakeFailure =
  | "disabled"
  | "too_short"
  | "too_long"
  | "rate_limited"
  | "budget_exhausted"
  | "timeout"
  | "llm_failed"
  | "invalid_output"
  | "no_workload";

/** Every message ends by pointing at the manual form, which always works. */
export const FAILURE_MESSAGES: Record<IntakeFailure, string> = {
  disabled: "The AI helper is switched off right now. Please fill in the form below.",
  too_short: "Please write a little more, for example the model you use, how many requests, and what they do.",
  too_long: `That description is too long. Please keep it under ${MAX_INPUT_CHARS} characters, or fill in the form below.`,
  rate_limited: "You have used the AI helper a few times already. Please try again later, or fill in the form below.",
  budget_exhausted: "The free AI helper has reached its daily limit. Please fill in the form below.",
  timeout: "The AI helper took too long to answer. Please try again, or fill in the form below.",
  llm_failed: "The AI helper is unavailable right now. Please fill in the form below.",
  invalid_output: "The AI helper's answer could not be used. Please try again, or fill in the form below.",
  no_workload: "I could not find an LLM workload in that text. Please try again, or fill in the form below.",
};

export type IntakeResponse =
  | { ok: true; lines: import("./schema").FormLine[] }
  | { ok: false; code: IntakeFailure; message: string };
