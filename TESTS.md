# Tests

All tests use [Vitest](https://vitest.dev). They are plain TypeScript functions with no network access and no API keys, so they run the same on a laptop and in CI.

## How to run

```bash
npm install
npm test                                  # all 83 tests
npx vitest run src/lib/engine.test.ts     # one file
npx vitest run -t "double-counted"        # tests whose name contains this text
```

CI (`.github/workflows/ci.yml`) runs lint, type-check and `npm test` on every push to `main`.

## Summary

| File | Tests | Covers |
|---|---|---|
| `src/lib/cost.test.ts` | 2 | The base monthly-cost formula |
| `src/lib/engine.test.ts` | 22 | The cost engine: every lever, the order they are applied in, and honesty about efficient setups |
| `src/lib/intake.test.ts` | 26 | Validation of LLM output, conversion to form lines, intake fallbacks and guards, saved form state |
| `src/lib/guards.test.ts` | 5 | The per-visitor rate limit and the daily spend cap, in memory and through the database |
| `src/lib/leads.test.ts` | 5 | The save form: its rules, where personal details go, and what happens when the email fails |
| `src/lib/stated.test.ts` | 4 | Checking the LLM's claims about what the user stated against the user's own text |
| `src/lib/advice.test.ts` | 4 | The ranked "what to test first" list and the trade-off sentences |
| `src/lib/reports.test.ts` | 6 | What a public report can contain, report ids, and saving and loading (with a fake database) |
| `src/lib/llm.test.ts` | 8 | The Gemini request and response handling, call pricing, and the schema we send (with a fake network) |

The engine tests use a tiny made-up price catalog, so they check the maths rather than today's prices. One test at the end of `engine.test.ts` checks the real catalog.

## `src/lib/cost.test.ts`
- charges input and output tokens at their own rates
- is zero when there are no requests

## `src/lib/engine.test.ts` (cost engine)
- **current spend:** matches a hand calculation
- **model downgrade:** picks the cheapest model that meets the quality bar; never recommends a model below a "must stay frontier" requirement; never recommends a model that is unrated for the task; respects excluded providers
- **prompt caching:** prices cache hits and writes with the model's real cache pricing; is skipped when it would cost more than not caching; **saves nothing when the repeated part is below the provider's minimum size**
- **model comparison:** prefers the current provider when it costs within 5% of the cheapest; shows our pick first, then fills up with pricier models when nothing is cheaper
- **batch pricing:** applies only to the share of traffic that can wait; gives nothing for a model with no batch discount
- **routing:** sends the assumed easy share to the cheapest efficient model and keeps the rest
- **levers are not double-counted:** the five levers add up exactly to the total saving; **prices caching on the recommended model, not on the one it replaces** (the explicit no-double-counting proof); applies Meterline's 20% to the cost after the other levers, not to today's bill
- **honesty about efficient setups:** reports no self-serve savings when the cheapest model is already in use; does not switch models for a saving below the switch margin
- **totals and input checks:** sums lines and annualises the saving; rejects impossible inputs
- **retired models:** never recommends one, still prices one for people who use it, and warns them when we suggest staying on it
- **real catalog integrity:** covers six providers, and every model has a positive price and a tier row; produces a sensible result for the brief's sample workload

## `src/lib/intake.test.ts` (LLM output validation and intake)
- **validating LLM output (9):** accepts a well-formed extraction; rejects a share above 1, a negative volume, a volume given as text, an unknown task, zero input tokens, an unknown inferred field name, an absurd token count; rejects more than six lines and payloads that are not objects
- **turning extraction into form lines (3):** converts volume to a month in code, not in the model; blanks a model id that is not in our catalog and marks it as needing a choice; keeps the model id and inferred flags when the model is known
- **success and fallbacks (6):** returns validated lines on success; falls back to the manual form when the model returns invalid data, when the provider call throws, and on timeout (both a reported timeout and a call that outlives the limit); says so when the text contains no workload
- **guards run before any money is spent (6):** does not call the LLM when the limits cannot be checked; rejects too-short and too-long input without calling the LLM; rate limits per IP but not across IPs; stops at the daily budget and never calls the LLM once it is spent; is off when disabled; keeps the reservation when the call fails, because it may have been billed
- **saved form state (2):** falls back to an empty form for missing, broken or outdated storage; restores a valid saved state exactly

## `src/lib/guards.test.ts`
- **in memory:** allows the limit, blocks the next call, and frees up after the window; refuses to pass the daily cap, counts real cost after settling, and resets the next UTC day
- **in the database:** asks the database, sends no readable IP address, and respects a refusal; switches the AI helper off in production if there is no database to count spending
- the configured cap can never exceed $5 a day, whatever the environment says

## `src/lib/leads.test.ts` (save form, with database and email faked)
- needs only an email, tidies it, and stores empty boxes as no answer
- rejects a bad email, an unknown spend band and overlong text
- **keeps the email and company out of the public report, and puts them in the private table**
- still saves the lead and says so honestly when the email cannot be sent
- saves and sends nothing for a bot, a bad email or a visitor over the limit

## `src/lib/stated.test.ts` (did the user really say that?)
- accepts values the user really wrote
- flags a stand-in for a model we do not list (from a live run: GPT-3.5 became GPT-6 Luna)
- flags a model named without its version, or with another version
- flags what was worked out from a hint, such as "nightly"

## `src/lib/advice.test.ts` (results page wording)
- the ranked list puts the biggest saving first and drops trivial ones
- the ranked list never adds up to more than the headline saving
- warns when an option is in a lower quality tier than today's model
- says staying put needs no migration

## `src/lib/reports.test.ts` (shared reports)
- **drops email, company and anything else that is not on the list** (the privacy proof)
- refuses empty, incomplete, oversized or malformed reports
- recalculates savings and ignores totals sent by the browser
- report ids are 12 URL-safe characters and do not repeat
- saves and loads a report, returning null when there is none
- fails loudly when the database is not set up

## `src/lib/llm.test.ts` (Gemini adapter, network faked)
- sends the key in a header, never in the URL, and asks for JSON
- returns the parsed answer, skips thoughts and counts thinking tokens as output
- returns an undefined payload when the answer is cut off or missing
- throws on an HTTP error, such as the free tier's 429
- reports an aborted call as a timeout
- ignores a model whose price we do not know, so the spend cap stays correct
- keeps the worst case for the longest allowed input under two cents
- the schema sent to Gemini leaves out the numeric and length limits that made Gemini reject it

## Not covered by automated tests (yet)
- The SQL functions in `supabase/limits-and-leads.sql`. We ran them by hand on Postgres 16: of 60 simultaneous reservations of $0.10 against a $2 cap, exactly 20 were accepted.
- The React components (form, results). They are checked by hand; browser tests are a candidate for later.
- The live LLM call. It needs a real API key, so it is exercised manually with the inputs listed in `PROMPTS.md`.
