import { z } from "zod";
import { MODELS } from "./models";
import type { WorkloadLine } from "./engine";
import { unstatedFields } from "./stated";

/**
 * One schema for every place a workload line enters the app: the AI intake output,
 * the saved form state, and (through `toWorkloadLine`) the cost engine.
 */

export const FIELD_KEYS = [
  "modelId",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "task",
  "quality",
  "repeatedPrefixShare",
  "batchableShare",
] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];

export const TASK_ENUM = z.enum(["chat", "classification", "summarisation", "code", "rag", "agentic"]);
export const QUALITY_ENUM = z.enum(["frontier", "good_enough", "cheapest"]);
export const PERIOD_ENUM = z.enum(["day", "week", "month", "year"]);
export type Period = z.infer<typeof PERIOD_ENUM>;

/** Sanity ceilings. They stop typos (an extra zero) and absurd model output, not real workloads. */
export const MAX_REQUESTS_PER_MONTH = 10_000_000_000;
export const MAX_TOKENS = 2_000_000;
export const MAX_LINES = 6;

/** Months are 30 days for volume conversion; the same simplification is shown to the user. */
export const PERIOD_TO_MONTH: Record<Period, number> = { day: 30, week: 52 / 12, month: 1, year: 1 / 12 };

/**
 * What we ask the LLM for. Note `volume` is a count plus a period: the model copies the
 * figure the user gave, and our code does the multiplication.
 */
export const extractedLineSchema = z.object({
  label: z.string().trim().min(1).max(60),
  /** A catalog id, or "" when the user named no model. */
  model_id: z.string().max(80),
  volume: z.object({
    count: z.number().finite().positive().max(MAX_REQUESTS_PER_MONTH),
    per: PERIOD_ENUM,
  }),
  input_tokens: z.number().finite().int().min(1).max(MAX_TOKENS),
  output_tokens: z.number().finite().int().min(1).max(MAX_TOKENS),
  task: TASK_ENUM,
  quality: QUALITY_ENUM,
  repeated_prefix_share: z.number().finite().min(0).max(1),
  batchable_share: z.number().finite().min(0).max(1),
  inferred_fields: z.array(z.enum(FIELD_KEYS)).max(FIELD_KEYS.length),
});

export type ExtractedLine = z.infer<typeof extractedLineSchema>;

export const extractionSchema = z.object({
  lines: z.array(extractedLineSchema).max(MAX_LINES),
});
export type Extraction = z.infer<typeof extractionSchema>;

/** A line as the form holds it: engine fields plus a label and which values were estimated. */
export const formLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().max(60),
  /** "" while the user has not chosen a model yet. */
  modelId: z.string().max(80),
  requestsPerMonth: z.number().finite().min(0).max(MAX_REQUESTS_PER_MONTH),
  inputTokens: z.number().finite().min(0).max(MAX_TOKENS),
  outputTokens: z.number().finite().min(0).max(MAX_TOKENS),
  task: TASK_ENUM,
  quality: QUALITY_ENUM,
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
  inferred: z.array(z.enum(FIELD_KEYS)).max(FIELD_KEYS.length),
});
export type FormLine = z.infer<typeof formLineSchema>;

export const savedStateSchema = z.object({
  v: z.literal(1),
  description: z.string().max(5000),
  lines: z.array(formLineSchema).max(MAX_LINES),
});
export type SavedState = z.infer<typeof savedStateSchema>;

export const EMPTY_STATE: SavedState = { v: 1, description: "", lines: [] };

/** Parse whatever is in storage. Anything unexpected becomes an empty form, never a crash. */
export function loadState(raw: string | null): SavedState {
  if (!raw) return EMPTY_STATE;
  try {
    const parsed = savedStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

const KNOWN_MODEL_IDS = new Set(MODELS.map((m) => m.id));

export function newLine(id: string): FormLine {
  return {
    id,
    label: "",
    modelId: "",
    requestsPerMonth: 0,
    inputTokens: 0,
    outputTokens: 0,
    task: "chat",
    quality: "good_enough",
    repeatedPrefixShare: 0,
    batchableShare: 0,
    inferred: [],
  };
}

/**
 * Turn validated LLM output into form lines. The multiplication happens here, in code.
 * A model id we do not know becomes "" (the user must pick) and is flagged as estimated.
 * A value is also flagged when `sourceText` does not back it up, whatever the LLM claimed.
 */
export function extractionToFormLines(extraction: Extraction, makeId: () => string, sourceText: string): FormLine[] {
  return extraction.lines.map((l) => {
    const known = KNOWN_MODEL_IDS.has(l.model_id);
    const inferred = new Set<FieldKey>([...l.inferred_fields, ...unstatedFields(l, sourceText)]);
    if (!known) inferred.add("modelId");
    return {
      id: makeId(),
      label: l.label,
      modelId: known ? l.model_id : "",
      requestsPerMonth: Math.round(l.volume.count * PERIOD_TO_MONTH[l.volume.per]),
      inputTokens: l.input_tokens,
      outputTokens: l.output_tokens,
      task: l.task,
      quality: l.quality,
      repeatedPrefixShare: l.repeated_prefix_share,
      batchableShare: l.batchable_share,
      inferred: [...inferred],
    };
  });
}

/** What is still missing before a line can be priced. Empty array means ready. */
export function lineProblems(line: Omit<FormLine, "inferred">): string[] {
  const problems: string[] = [];
  const name = line.label.trim() || "Unnamed line";
  if (!KNOWN_MODEL_IDS.has(line.modelId)) problems.push(`${name}: choose the model you use today.`);
  if (!(line.requestsPerMonth > 0)) problems.push(`${name}: enter requests per month.`);
  if (!(line.inputTokens > 0)) problems.push(`${name}: enter average input tokens.`);
  if (!(line.outputTokens > 0)) problems.push(`${name}: enter average output tokens.`);
  return problems;
}

export function toWorkloadLine(line: Omit<FormLine, "inferred">): WorkloadLine {
  return {
    id: line.id,
    modelId: line.modelId,
    requestsPerMonth: line.requestsPerMonth,
    inputTokens: line.inputTokens,
    outputTokens: line.outputTokens,
    task: line.task,
    quality: line.quality,
    repeatedPrefixShare: line.repeatedPrefixShare,
    batchableShare: line.batchableShare,
  };
}
