/**
 * Model catalog. Every number here must trace to PRICING_SOURCES.md.
 * All prices are US dollars per 1 million tokens, standard (non-priority) tier.
 */
export type Provider = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "together";
export type SizeClass = "flagship" | "mid" | "small";

export const PROVIDER_NAMES: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Open-weight on Together AI",
};

export interface BatchPrice {
  input: number;
  output: number;
  /** Cached-input price on batch traffic. If absent we assume caching does NOT stack with batch. */
  cachedRead?: number;
  /** Cache-write price on batch traffic. Absent = same as the batch `input` price. */
  cacheWrite?: number;
}

export interface ModelInfo {
  id: string;
  provider: Provider;
  name: string;
  sizeClass: SizeClass;
  input: number;
  output: number;
  /** Price per 1M cached input tokens (a cache hit). Absent = no caching offered. */
  cachedRead?: number;
  /** Price per 1M tokens written to the cache. Absent = same as `input` (no write surcharge). */
  cacheWrite?: number;
  /** The repeated prefix must be at least this many tokens to be cached. Absent = not published by the provider. */
  cacheMinTokens?: number;
  /** Per 1M cached tokens per hour of storage (Gemini explicit caching). */
  cacheStoragePerMTokHour?: number;
  /** Absent = the provider has no batch discount we can verify. */
  batch?: BatchPrice;
  /**
   * The provider is withdrawing it. People may still be paying for it and old shared reports name it,
   * so it can be chosen as today's model, but the engine never recommends it.
   */
  retired?: true;
  notes?: string;
}

export const MODELS: ModelInfo[] = [
  // --- Anthropic ---
  { id: "anthropic/opus-5.6", provider: "anthropic", name: "Claude Opus 5.6", sizeClass: "flagship",
    input: 4, output: 20, cachedRead: 0.2, cacheWrite: 5, cacheMinTokens: 512, batch: { input: 2, output: 10 } },
  { id: "anthropic/fable-5.2", provider: "anthropic", name: "Claude Fable 5.2", sizeClass: "flagship",
    input: 8, output: 40, cachedRead: 0.2, cacheWrite: 10, cacheMinTokens: 512, batch: { input: 4, output: 20 } },
  { id: "anthropic/sonnet-5.6", provider: "anthropic", name: "Claude Sonnet 5.6", sizeClass: "mid",
    input: 2, output: 10, cachedRead: 0.1, cacheWrite: 2.5, cacheMinTokens: 512, batch: { input: 1, output: 5 } },
  { id: "anthropic/haiku-5.5", provider: "anthropic", name: "Claude Haiku 5.5", sizeClass: "small",
    input: 0.1, output: 0.5, cachedRead: 0.01, cacheWrite: 0.125, cacheMinTokens: 512, batch: { input: 0.05, output: 0.25 },
    notes: "Price shown is for prompts up to 100k tokens; longer prompts cost 5x." },

  // --- OpenAI ---
  { id: "openai/gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", sizeClass: "flagship",
    input: 8, output: 40, cachedRead: 0.4, cacheWrite: 10, cacheMinTokens: 1024,
    batch: { input: 4, output: 20, cachedRead: 0.2, cacheWrite: 5 },
    notes: "Higher rates above 272k input tokens." },
  { id: "openai/gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", sizeClass: "mid",
    input: 2, output: 10, cachedRead: 0.1, cacheWrite: 2.5, cacheMinTokens: 1024,
    batch: { input: 1, output: 5, cachedRead: 0.05, cacheWrite: 1.25 } },
  { id: "openai/gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", sizeClass: "mid",
    input: 1, output: 5, cachedRead: 0.05, cacheWrite: 1.25, cacheMinTokens: 1024,
    batch: { input: 0.5, output: 2.5, cachedRead: 0.025, cacheWrite: 0.625 } },
  { id: "openai/gpt-6-luna", provider: "openai", name: "GPT-6 Luna", sizeClass: "small",
    input: 0.1, output: 0.5, cachedRead: 0.01, cacheWrite: 0.125, cacheMinTokens: 1024,
    batch: { input: 0.05, output: 0.25, cachedRead: 0.005, cacheWrite: 0.0625 } },

  // --- Google (Gemini) ---
  { id: "google/gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", sizeClass: "flagship",
    input: 4, output: 20, cachedRead: 0.2, cacheWrite: 5, cacheMinTokens: 4096,
    batch: { input: 2, output: 10, cachedRead: 0.1, cacheWrite: 2.5 },
    notes: "Cache-write fee is announced for 2027-01-12." },
  { id: "google/gemini-4-argon", provider: "google", name: "Gemini 4 Argon", sizeClass: "flagship", retired: true,
    input: 4, output: 20, cachedRead: 0.2, cacheWrite: 5, cacheMinTokens: 4096,
    batch: { input: 2, output: 10, cachedRead: 0.1, cacheWrite: 2.5 },
    notes: "Since 2026-12-15 Google sends these requests to Gemini 4 Carbon at Carbon's rates." },
  { id: "google/gemini-3.8-flash", provider: "google", name: "Gemini 3.8 Flash", sizeClass: "mid",
    input: 1.5, output: 7.5, cachedRead: 0.15, cacheMinTokens: 4096,
    batch: { input: 0.75, output: 3.75, cachedRead: 0.075 },
    notes: "Google's announced rates from 2027-01-01. Half of this until 2026-12-31, but reports outlive the change." },
  { id: "google/gemini-3.5-flash-lite", provider: "google", name: "Gemini 3.5 Flash-Lite", sizeClass: "small",
    input: 0.3, output: 2.5, cachedRead: 0.03, cacheMinTokens: 4096, cacheStoragePerMTokHour: 1, batch: { input: 0.15, output: 1.25, cachedRead: 0.015 } },

  // --- Mistral ---
  { id: "mistral/large-4", provider: "mistral", name: "Mistral Large 4", sizeClass: "flagship",
    input: 0.7, output: 2.1, cachedRead: 0.07, cacheMinTokens: 64, batch: { input: 0.35, output: 1.05 },
    notes: "Batch = 50% off per Mistral's pricing page; cache + batch stacking not documented." },
  { id: "mistral/5-flash", provider: "mistral", name: "Mistral 5 Flash", sizeClass: "mid",
    input: 0.21, output: 0.6, cachedRead: 0.025, cacheMinTokens: 64, batch: { input: 0.105, output: 0.3 } },
  { id: "mistral/5-nano", provider: "mistral", name: "Mistral 5 Nano", sizeClass: "small",
    input: 0.105, output: 0.3, cachedRead: 0.0125, cacheMinTokens: 64, batch: { input: 0.0525, output: 0.15 } },
  { id: "mistral/small-4", provider: "mistral", name: "Mistral Small 4", sizeClass: "small",
    input: 0.15, output: 0.6, batch: { input: 0.075, output: 0.3 }, notes: "No cached price is listed." },
  { id: "mistral/large-3", provider: "mistral", name: "Mistral Large 3", sizeClass: "flagship", retired: true,
    input: 0.5, output: 1.5, cachedRead: 0.05, cacheMinTokens: 64, batch: { input: 0.25, output: 0.75 },
    notes: "Deprecated 2026-10-31, switched off 2027-04-30." },
  { id: "mistral/medium-3.5", provider: "mistral", name: "Mistral Medium 3.5", sizeClass: "mid", retired: true,
    input: 1.5, output: 7.5, cachedRead: 0.15, cacheMinTokens: 64, batch: { input: 0.75, output: 3.75 },
    notes: "Deprecated 2026-10-31, switched off 2027-04-30." },

  // --- DeepSeek (peak-hour rates, the conservative choice; off-peak is half) ---
  { id: "deepseek/v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", sizeClass: "flagship",
    input: 1.32, output: 3.96, cachedRead: 0.044,
    notes: "No batch API. Peak rate shown; off-peak is half. No mid-size model exists." },
  { id: "deepseek/flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", sizeClass: "small",
    input: 0.3, output: 1.2, cachedRead: 0.006, notes: "No batch API. Peak rate shown; off-peak is half." },

  // --- Open-weight models on Together AI (no batch discount we can verify) ---
  { id: "together/kimi-k3.1-pro", provider: "together", name: "Kimi K3.1 Pro", sizeClass: "flagship",
    input: 2, output: 10, cachedRead: 0.2 },
  { id: "together/muse-spark-open", provider: "together", name: "Muse Spark Open 816B", sizeClass: "mid",
    input: 1.25, output: 4.25, cachedRead: 0.15 },
  { id: "together/muse-glimmer-30b", provider: "together", name: "Muse Glimmer 30B", sizeClass: "small",
    input: 0.35, output: 1.5, cachedRead: 0.04 },
];

export function getModel(id: string, catalog: ModelInfo[] = MODELS): ModelInfo {
  const found = catalog.find((m) => m.id === id);
  if (!found) throw new Error(`Unknown model id: ${id}`);
  return found;
}