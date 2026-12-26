# Model tiers

Tiers decide which cheaper models the engine may recommend. Lower is better.

- **Tier 1, frontier:** the most capable models a provider sells.
- **Tier 2, strong:** capable general-purpose models, fine when "good enough" is acceptable.
- **Tier 3, efficient:** small models for bounded, high-volume work.
- **Unrated:** no entry for that task. The engine never recommends it.

A "must stay frontier" line only accepts tier 1. "Good enough" accepts tiers 1–2. "Cheapest that works" accepts tiers 1–3.

## Sources
- **S1** Artificial Analysis Intelligence Index v5.1: https://www.artificialanalysis.ai/models (copy retrieved 2026-12-21). Opus 5.6 65, Fable 5.2 62, GPT-6.3 Astra 61 (top group); Kimi K3.1 Pro 43 (top open-weight); DeepSeek V4.1 Flash 38. Read again on 2026-12-24 from https://artificialanalysis.ai/leaderboards/models: Sonnet 5.6 59, GPT-6.2 Sol 54, GPT-6.1 Terra 47, Kimi K3.1 Pro 43, DeepSeek V4.1 Flash 40, Haiku 5.5 34, GPT-6 Luna 24, all at maximum effort. Checked in a browser on 2026-12-26 with the same scores. Added that day: Gemini 4 Carbon 55 (high effort), Mistral 5 Flash 37, Mistral 5 Nano 34, Mistral Large 4 24 (high effort).
- **S2** SWE-bench Verified, self-reported: https://www.llm-stats.com/benchmarks/swe-bench-verified. Fable 5 0.950, Sonnet 5 0.852, DeepSeek V4 Pro Max 0.806, DeepSeek V4 Flash Max 0.790, Mistral Medium 3.5 0.776, Muse Spark 0.774, Muse Glimmer 30B 0.760. Scores are for the named versions, which can differ from the versions we price.
- **S3** Anthropic, choosing a model: https://platform.claude.com/docs/en/about-claude/models/choosing-a-model. Haiku 5.5 is for "classification, extraction, and routing"; Sonnet 5.6 for "well-scoped coding, agent, and enterprise workloads"; Opus 5.6 and Fable 5.2 for long-running agentic work.
- **S4** OpenAI, model selection: https://developers.openai.com/api/docs/guides/model-selection. Luna for "extract fields, and triage routine requests"; Terra for "concise summaries, and fix narrowly scoped bugs"; Sol for everyday work and multistep workflows; Astra for hard coding and research.
- **S5** Google, Gemini 3.1 Flash-Lite model page: https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite. Suited to "data extraction", classification, summarization and routing. This is the previous Flash-Lite version, so it supports Flash-Lite 3.5 only by analogy.
- **S6** RouteLLM, arXiv 2406.18665: https://arxiv.org/abs/2406.18665. Routing easy requests to a cheaper model cuts cost substantially on public benchmarks.
- **S7** Artificial Analysis on Gemini 3.8 Flash, September 2026: https://x.com/ArtificialAnlys/status/2095177419489739063. It scored 59 at high effort. The index has been updated since, so do not compare this number directly with S1.

## Placements

| Model | Chat | Classification | Summarisation | Code | RAG | Agentic | Evidence |
|---|---|---|---|---|---|---|---|
| Claude Opus 5.6 | 1 | 1 | 1 | 1 | 1 | 1 | S1, S3 |
| Claude Fable 5.2 | 1 | 1 | 1 | 1 | 1 | 1 | S1, S3 |
| Claude Sonnet 5.6 | 2 | 2 | 2 | 2 | 2 | 2 | S1, S3 |
| Claude Haiku 5.5 | 3 | 3 | 3 | — | 3 | — | S1, S3 |
| GPT-6.3 Astra | 1 | 1 | 1 | 1 | 1 | 1 | S1, S4 |
| GPT-6.2 Sol | 2 | 2 | 2 | 2 | 2 | 2 | S1, S4 |
| GPT-6.1 Terra | 2 | 2 | 2 | 2 | 2 | — | S1, S4 |
| GPT-6 Luna | — | 3 | — | — | — | — | S1, S4 |
| Gemini 4 Carbon | 2 | 2 | 2 | 2 | 2 | 2 | S1; agentic is judgment |
| Gemini 4 Argon (retired) | 2 | 2 | 2 | 2 | 2 | 2 | Requests go to Carbon |
| Gemini 3.8 Flash | 2 | 2 | 2 | 2 | 2 | — | S7 |
| Gemini 3.5 Flash-Lite | 3 | 3 | 3 | — | 3 | — | S5 by analogy |
| Mistral Large 4 | — | — | — | — | — | — | Unrated, see 3 |
| Mistral 5 Flash | 3 | 3 | 3 | 3 | 3 | — | S1 |
| Mistral 5 Nano | 3 | 3 | 3 | — | 3 | — | S1 |
| Mistral Medium 3.5 (retired) | 2 | 2 | 2 | 2 | 2 | — | S2 (code); rest judgment |
| Mistral Large 3 (retired) | — | — | — | — | — | — | Unrated |
| Mistral Small 4 | — | — | — | — | — | — | Unrated |
| DeepSeek V4 Pro | 2 | 2 | 2 | 2 | 2 | — | S2 (code); rest judgment |
| DeepSeek V4.1 Flash | 3 | 3 | 3 | 3 | 3 | — | S1, S2 |
| Kimi K3.1 Pro | 2 | 2 | 2 | 2 | 2 | — | S1 |
| Muse Spark Open 816B | 2 | 2 | 2 | 2 | 2 | — | S2, judgment |
| Muse Glimmer 30B | 3 | 3 | 3 | 3 | 3 | — | S2 |

## Where we used judgment
1. **Task types without a benchmark.** We found no public classification, summarisation, chat or RAG benchmark covering these models. Those placements follow the provider's own guidance (S3–S5) and the overall index (S1). Treat them as defaults to be tested on your own data.
2. **Gemini 4 Carbon is tier 2, not tier 1.** Google sells it as its flagship, but it scores 55, below Claude Sonnet 5.6 (59), which is tier 2. Google therefore has no tier 1 model here. Carbon replaced Gemini 4 Argon, which we had placed in tier 1 with no score behind it.
   **GPT-6.1 Terra moved from tier 3 to tier 2 on 2026-12-24.** We first placed it by OpenAI's description alone. Its index score (47) is above Kimi K3.1 Pro (43), which was already tier 2, so leaving it in tier 3 was inconsistent.
3. **Mistral.** Large 4 is unrated because it scores 24, below every general-purpose model we rate. Small 4 is listed without a score, and Large 3 is not listed. 5 Flash (37) and 5 Nano (34) sit beside DeepSeek V4.1 Flash (40) and Haiku 5.5 (34) in tier 3. Both are only days old, so test them first.
4. **Muse Spark Open 816B.** The score in S2 is for "Muse Spark"; we have not confirmed it is the same model as the Together-hosted "Open" variant.
5. **Version mismatch.** Several scores belong to earlier versions (Sonnet 5, Fable 5, V4 Pro Max). We assume later versions score no lower.
6. **Agentic is stricter.** Only models whose provider documents agentic or multistep use are rated.
7. **Routing shares.** The share of easy requests sent to a small model is set by us (chat 50%, classification 80%, summarisation 50%, RAG 40%, code 20%, agentic 10%; halved for "must stay frontier"). RouteLLM (S6) reports larger savings on its benchmarks, so these are cautious guesses, not measurements. The routing target must be a tier 3 model for that task, so agentic lines get no routing.
8. **Data location.** DeepSeek is hosted by its maker, so a user with data-residency limits may need to exclude it. The engine supports excluding providers.
9. **Retired models.** Models a provider is withdrawing can be chosen as today's model, so people still paying for them get an answer, but the engine never recommends them.
10. **Scores we looked for and did not find (2026-12-26).** Gemini 3.5 Flash-Lite and Mistral Small 4 appear on Artificial Analysis without a score.
