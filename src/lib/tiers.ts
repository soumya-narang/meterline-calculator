/**
 * Quality tiers per task type. Evidence and judgment calls for every placement
 * are written up in MODEL_TIERS.md. A model with no entry for a task is
 * "unrated": the engine never recommends it for that task.
 *
 *   1 = frontier, 2 = strong, 3 = efficient (fine for bounded, high-volume work)
 */
export type Tier = 1 | 2 | 3;
export type TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";
export type QualityNeed = "frontier" | "good_enough" | "cheapest";

export const TASK_TYPES: TaskType[] = ["chat", "classification", "summarisation", "code", "rag", "agentic"];

export type TierTable = Record<string, Partial<Record<TaskType, Tier>>>;

const all = (t: Tier): Partial<Record<TaskType, Tier>> => ({
  chat: t, classification: t, summarisation: t, code: t, rag: t, agentic: t,
});

export const TIERS: TierTable = {
  "anthropic/opus-5.6": all(1),
  "anthropic/fable-5.2": all(1),
  "anthropic/sonnet-5.6": all(2),
  "anthropic/haiku-5.5": { chat: 3, classification: 3, summarisation: 3, rag: 3 },

  "openai/gpt-6.3-astra": all(1),
  "openai/gpt-6.2-sol": all(2),
  "openai/gpt-6.1-terra": { chat: 2, classification: 2, summarisation: 2, rag: 2, code: 2 },
  "openai/gpt-6-luna": { classification: 3 },

  "google/gemini-4-carbon": all(2),
  "google/gemini-4-argon": all(2),
  "google/gemini-3.8-flash": { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2 },
  "google/gemini-3.5-flash-lite": { chat: 3, classification: 3, summarisation: 3, rag: 3 },

  // Priced but unrated: Large 4 scores too low, and Large 3 and Small 4 have no score (see MODEL_TIERS.md).
  "mistral/large-4": {},
  "mistral/large-3": {},
  "mistral/5-flash": { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3 },
  "mistral/5-nano": { chat: 3, classification: 3, summarisation: 3, rag: 3 },
  "mistral/medium-3.5": { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2 },
  "mistral/small-4": {},

  "deepseek/v4-pro": { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2 },
  "deepseek/flash": { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3 },

  "together/kimi-k3.1-pro": { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2 },
  "together/muse-spark-open": { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2 },
  "together/muse-glimmer-30b": { chat: 3, classification: 3, summarisation: 3, rag: 3, code: 3 },
};

/** Worst (highest-numbered) tier that still meets the user's quality requirement. */
export const MAX_TIER_FOR: Record<QualityNeed, Tier> = {
  frontier: 1,
  good_enough: 2,
  cheapest: 3,
};