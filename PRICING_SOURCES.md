# Pricing sources

Every price in `src/lib/models.ts` is listed here with its official page. All prices are US dollars per 1M tokens, standard (non-priority) tier, short-context rates.

**How these were checked.** Prices were first read on 2026-12-22 through a fetch tool that returns a stored copy of each page. On 2026-12-26 we opened every page in a browser and compared each number. Anthropic, OpenAI, DeepSeek and Together AI matched. Google and Mistral had withdrawn models, so their sections below were updated the same day.

Where a provider lists no cache-write fee, the engine assumes a cache write costs the normal input price. Where a provider does not document that batch and caching stack, the engine assumes they do not.

## Anthropic
Source: https://platform.claude.com/docs/about-claude/pricing (stored copy, no retrieval date shown)
- Claude Opus 5.6: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Claude Sonnet 5.6: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Claude Haiku 5.5: input $0.10 / output $0.50 per 1M tokens, for prompts up to 100k tokens (prompts above 100k: $0.50 / $2.50) — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Prompt caching, 5-minute write / read: Opus 5.6 $5 / $0.20; Fable 5.2 $10 / $0.20; Sonnet 5.6 $2.50 / $0.10; Haiku 5.5 $0.125 / $0.01 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Batch API: 50% off input and output (Opus 5.6 $2 / $10; Fable 5.2 $4 / $20; Sonnet 5.6 $1 / $5; Haiku 5.5 $0.05 / $0.25) — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- The engine uses the 5-minute cache-write price. 1-hour writes cost more (Fable 5.2 $16; Opus 5.6 $8; Sonnet 5.6 $4; Haiku 5.5 $0.20) and are not modelled. Nor are Haiku 5.5's rates above 100k tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-26

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (stored copy retrieved 2026-12-21 13:05 UTC)
- GPT-6.3 Astra: input $8 / output $40 per 1M tokens (above 272k input tokens: $16 / $60) — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Cached input (read) per 1M tokens: Astra $0.40; Sol $0.10; Terra $0.05; Luna $0.01 — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- Cache write, 30-minute lifetime, per 1M tokens: Astra $10; Sol $2.50; Terra $1.25; Luna $0.125 (batch: $5; $1.25; $0.625; $0.0625). An earlier version of this file wrongly said there was no write fee — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- Batch tier, input / cached input / output: Astra $4 / $0.20 / $20; Sol $1 / $0.05 / $5; Terra $0.50 / $0.025 / $2.50; Luna $0.05 / $0.005 / $0.25 — https://developers.openai.com/api/docs/pricing — checked 2026-12-22

## Google (Gemini)
Source: https://aistudio.google.com/docs/pricing
- Gemini 4 Carbon: input $4 / output $20 per 1M tokens, cached input $0.20, batch $2 / $10, batch cached $0.10 — https://aistudio.google.com/docs/pricing — checked 2026-12-26
- Gemini 4 Argon (retired): deprecated by Google. Since 2026-12-15 its requests go to Gemini 4 Carbon at Carbon's rates, so we price it the same and never recommend it — https://ai.google.dev/gemini-api/docs/models/gemini-4-argon — checked 2026-12-26
- Gemini 4 cache writes cost 1.25x the input price from 2027-01-12. We already use that rate for Carbon ($5, batch $2.50) — https://aistudio.google.com/docs/caching — checked 2026-12-24
- Gemini 3.8 Flash: input $1.50 / output $7.50 per 1M tokens, cached input $0.15, batch $0.75 / $3.75, batch cached $0.075. **These are the announced rates from 2027-01-01.** Until 2026-12-31 every rate is half of this. We use the new rates already, because a saved report would otherwise recommend a price that ends within days — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Gemini 3.8 Flash cache storage: the price page lists $0.50 per 1M tokens per hour ($1.00 from 2027-01-01). Google says implicit caching, the automatic kind, has no storage fee. The engine assumes implicit caching for 3.8 Flash, so it adds none — https://aistudio.google.com/docs/caching — checked 2026-12-26
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens, cached input $0.03 plus $1.00 per 1M tokens per hour storage (we include it, the cautious choice, because the caching page does not list this model), batch $0.15 / $1.25, batch cached $0.015 — https://aistudio.google.com/docs/pricing — checked 2026-12-24

### Used by our own intake (not in the calculator)
- Gemini 3.6 Flash: same rates and same 2027-01-01 increase as Gemini 3.8 Flash. The spend cap counts both at the higher 2027 rates — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- The intake's default model is Gemini 3.5 Flash-Lite, free of charge on the free tier, where Google may use inputs to improve its products — https://aistudio.google.com/docs/pricing — checked 2026-12-24

## Mistral
Source: https://docs.mistral.ai/inference/pricing (the earlier address, `docs.mistral.ai/models/pricing`, no longer works)
- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens, cached input $0.07 — https://docs.mistral.ai/inference/pricing — checked 2026-12-26
- Mistral 5 Flash: input $0.21 / output $0.60, cached input $0.025 — https://docs.mistral.ai/inference/pricing — checked 2026-12-26
- Mistral 5 Nano: input $0.105 / output $0.30, cached input $0.0125 — https://docs.mistral.ai/inference/pricing — checked 2026-12-26
- Mistral Small 4: input $0.15 / output $0.60. No cached price is listed any more, so we give it no caching saving — https://docs.mistral.ai/inference/pricing — checked 2026-12-26
- Mistral Large 3 ($0.50 / $1.50, cached $0.05) and Medium 3.5 ($1.50 / $7.50, cached $0.15) were deprecated on 2026-10-31 and switch off on 2027-04-30. They are no longer on the price page, so these are the last prices we read, on 2026-12-22. We keep them for people still paying for them and never recommend them — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-26
- Batch: 50% off — https://mistral.ai/pricing — checked 2026-12-26

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing (stored copy retrieved 2026-12-21 23:00 UTC)
- DeepSeek V4 Pro: cache miss $1.32 / cache hit $0.044 / output $3.96 per 1M tokens at peak; off-peak is half — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- DeepSeek V4.1 Flash: cache miss $0.30 / cache hit $0.006 / output $1.20 at peak; off-peak is half — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Peak hours are 01:00–04:00 and 06:00–10:00 UTC on weekdays. The engine uses peak rates, the conservative choice. No batch API is listed.

## Open-weight models on Together AI
Source: https://docs.together.ai/docs/serverless/models (stored copy retrieved 2026-10-28, **older than the others**)
- Kimi K3.1 Pro: input $2 / output $10 per 1M tokens, cached input $0.20 — https://docs.together.ai/docs/serverless/models — checked 2026-12-22
- Muse Spark Open 816B A42B: input $1.25 / output $4.25, cached input $0.15 — https://docs.together.ai/docs/serverless/models — checked 2026-12-22
- Muse Glimmer 30B: input $0.35 / output $1.50, cached input $0.04 — https://docs.together.ai/docs/serverless/models — checked 2026-12-22
- Batch: Together says some models are "discounted up to 50%" for batch, without naming which. The engine assumes no batch discount for these models — https://docs.together.ai/docs/inference/pricing — checked 2026-12-22

## Smallest prompt that can be cached
Providers ignore a repeated prefix below a minimum size, so the engine gives short prompts no caching saving.

- Anthropic (Opus 5.6, Fable 5.2, Sonnet 5.6, Haiku 5.5): 512 tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
- OpenAI (GPT-5.6 and later): 1,024 tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-24
- Google (Gemini 4 models and 3.8 Flash): 4,096 tokens — https://aistudio.google.com/docs/caching — checked 2026-12-26. 3.5 Flash-Lite is not in Google's table; we assume the same 4,096.
- Mistral: 64 tokens — https://docs.mistral.ai/studio-api/conversations/advanced/prompt-caching — checked 2026-12-24
- DeepSeek and Together AI publish no number. We assume 1,024 tokens (`DEFAULT_CACHE_MIN_TOKENS`) — https://api-docs.deepseek.com/guides/kv_cache, https://docs.together.ai/docs/inference/chat/prompt-caching — checked 2026-12-24

## Not included
- **A DeepSeek mid-tier.** Its price page lists two current models, so we include its flagship and its smallest. Every other provider has all three sizes.
- **Gemini 4 Neon and Hydrogen.** Google also sells these. We kept one model per size for Google.
- **Groq.** Its pricing page did not load as a price list through our tools (it returned a marketing page), so no Groq price is used. Together AI serves the open-weight row instead.
- **Meterline's discount.** A flat 20% off list price is a stated assumption from the product brief, not a published price.