# Pricing sources

Every price in `src/lib/models.ts` is listed here with its official page. All prices are US dollars per 1M tokens, standard (non-priority) tier, short-context rates.

**How these were checked.** On 2026-12-22 each page was read through an automated fetch tool that returns a stored copy of the page. The copy's own retrieval date is given for each provider. Re-open every URL in a browser, confirm each number, and note the date you did so before relying on this file.

Where a provider lists no cache-write fee, the engine assumes a cache write costs the normal input price. Where a provider does not document that batch and caching stack, the engine assumes they do not.

## Anthropic
Source: https://platform.claude.com/docs/about-claude/pricing (stored copy, no retrieval date shown)
- Claude Opus 5.6: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Claude Sonnet 5.6: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Claude Haiku 5.5: input $0.10 / output $0.50 per 1M tokens, for prompts up to 100k tokens (prompts above 100k: $0.50 / $2.50) — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Prompt caching, 5-minute write / read: Opus 5.6 $5 / $0.20; Fable 5.2 $10 / $0.20; Sonnet 5.6 $2.50 / $0.10; Haiku 5.5 $0.125 / $0.01 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22
- Batch API: 50% off input and output (Opus 5.6 $2 / $10; Fable 5.2 $4 / $20; Sonnet 5.6 $1 / $5; Haiku 5.5 $0.05 / $0.25) — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-22

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (stored copy retrieved 2026-12-21 13:05 UTC)
- GPT-6.3 Astra: input $8 / output $40 per 1M tokens (above 272k input tokens: $16 / $60) — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Cached input (read) per 1M tokens: Astra $0.40; Sol $0.10; Terra $0.05; Luna $0.01. No separate write fee is listed — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Batch tier, input / cached input / output: Astra $4 / $0.20 / $20; Sol $1 / $0.05 / $5; Terra $0.50 / $0.025 / $2.50; Luna $0.05 / $0.005 / $0.25 — https://developers.openai.com/api/docs/pricing — checked 2026-12-22

## Google (Gemini)
Source: https://ai.google.dev/gemini-api/docs/pricing (stored copy retrieved 2026-10-27, **older than the others**; only the first 100,000 of about 170,000 characters were read)
- Gemini 4 Argon: input $4 / output $20 per 1M tokens, cached input $0.20, batch $2 / $10, batch cached $0.10. These are the rates from 2026-12-01; the page showed $2 / $10 before that date — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- Gemini 3.8 Flash: input $1.50 / output $7.50 per 1M tokens, cached input $0.15 plus $1.00 per 1M tokens per hour storage, batch $0.75 / $3.75, batch cached $0.075. **These are the announced rates from 2027-01-01.** Until 2026-12-31 every rate is half of this. We use the new rates already, because a saved report would otherwise recommend a price that ends within days — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens, cached input $0.03 plus $1.00 per 1M tokens per hour storage, batch $0.15 / $1.25, batch cached $0.015 — https://aistudio.google.com/docs/pricing — checked 2026-12-24

### Used by our own intake (not in the calculator)
- Gemini 3.6 Flash: same rates and same 2027-01-01 increase as Gemini 3.8 Flash. The spend cap counts both at the higher 2027 rates — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- The intake's default model is Gemini 3.5 Flash-Lite, free of charge on the free tier, where Google may use inputs to improve its products — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Google's pricing page now redirects from `ai.google.dev/gemini-api/docs/pricing` to the address above.

## Mistral
Source: https://docs.mistral.ai/models/pricing (stored copy, no date shown)
- Mistral Large 3: input $0.50 / output $1.50 per 1M tokens, cached input $0.05 — https://docs.mistral.ai/models/pricing — checked 2026-12-22
- Mistral Medium 3.5: input $1.50 / output $7.50, cached input $0.15 — https://docs.mistral.ai/models/pricing — checked 2026-12-22
- Mistral Small 4: input $0.15 / output $0.60, cached input $0.015 — https://docs.mistral.ai/models/pricing — checked 2026-12-22
- Batch: 50% discount ("running large workloads at a 50% discount") — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-22 (copy retrieved 2026-12-21)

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

## Not included
- **Groq.** Its pricing page did not load as a price list through our tools (it returned a marketing page), so no Groq price is used. Together AI serves the open-weight row instead.
- **Meterline's discount.** A flat 20% off list price is a stated assumption from the product brief, not a published price.