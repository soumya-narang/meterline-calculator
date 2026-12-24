import { MODELS } from "./models";
import type { ExtractedLine, FieldKey, Period } from "./schema";

/**
 * Which values can we NOT find in the user's own words?
 *
 * The LLM is asked to list what it guessed, but live runs showed it forgets some. So we check its
 * answer against the text ourselves. The check is strict on purpose: a value wrongly marked
 * "estimated" costs the user a glance, while an unmarked guess ends up in a dollar figure.
 */

const MULTIPLIER: Record<string, number> = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9 };

const PERIOD_WORDS: Record<Period, RegExp> = {
  day: /\b(a|per|each|every)\s+day\b|\bdaily\b|\/\s*day\b/i,
  week: /\b(a|per|each|every)\s+week\b|\bweekly\b|\/\s*week\b/i,
  month: /\b(a|per|each|every)\s+month\b|\bmonthly\b|\/\s*month\b/i,
  year: /\b(a|per|each|every)\s+year\b|\byearly\b|\bannually\b|\/\s*year\b/i,
};

/** Every number in the text, with "40k" and "2 million" written out in full. */
function numbersIn(text: string): number[] {
  const matches = text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(k|m|b|thousand|million|billion)?\b/gi);
  return [...matches].map(([, digits, unit]) => Number(digits.replaceAll(",", "")) * (MULTIPLIER[unit?.toLowerCase()] ?? 1));
}

/** Every percentage in the text, as a share: "70%" is 0.7. */
function sharesIn(text: string): number[] {
  return [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:%|percent\b)/gi)].map(([, n]) => Number(n) / 100);
}

const includes = (values: number[], wanted: number) => values.some((v) => Math.abs(v - wanted) <= Math.abs(wanted) * 1e-6);

/** True only for the full name with its version. "Sonnet" alone could be an older, differently priced model. */
function namesModel(text: string, modelId: string): boolean {
  const model = MODELS.find((m) => m.id === modelId);
  if (!model) return false;
  const words = model.name.replace(/^Claude /, "").split(/[\s-]+/).map((w) => w.replaceAll(".", "\\."));
  return new RegExp(`(?<![a-z0-9.])${words.join("[\\s-]*")}(?![a-z0-9]|\\.\\d)`, "i").test(text);
}

export function unstatedFields(line: ExtractedLine, text: string): FieldKey[] {
  const numbers = numbersIn(text);
  const shares = sharesIn(text);
  const fields: FieldKey[] = [];
  if (!namesModel(text, line.model_id)) fields.push("modelId");
  if (!includes(numbers, line.volume.count) || !PERIOD_WORDS[line.volume.per].test(text)) fields.push("requestsPerMonth");
  if (!includes(numbers, line.input_tokens)) fields.push("inputTokens");
  if (!includes(numbers, line.output_tokens)) fields.push("outputTokens");
  if (!includes(shares, line.repeated_prefix_share)) fields.push("repeatedPrefixShare");
  if (!includes(shares, line.batchable_share)) fields.push("batchableShare");
  return fields;
}
