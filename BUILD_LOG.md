## Day 1 — 2026-12-21

**Hours worked:** 3

**Shipped today:** Scaffolded the Next.js + TypeScript project, implemented the initial monthly cost calculation formula with tests, configured GitHub Actions CI, and completed outreach for three customer discovery conversations.

**Learned:** Took time to understand the implementation of the monthly cost calculation, particularly how input and output token usage are multiplied by their respective prices and scaled to calculate monthly expenditure. Understood how unit tests validate individual cases and how Git interactive rebasing, and commit history management work in practice. Also understood how GitHub Actions automates linting, type-checking, and test execution.

**Stuck on:** Understanding how to rewrite complete Git messages using interactive rebase.

**Tomorrow:** Research official model pricing, establish model quality tiers, develop the cost engine, and conduct scheduled customer discovery conversations.



## Day 2 — 2026-12-22

**Hours worked:** 2.5

**Shipped today:** Model catalog, PRICING\_SOURCES.md, Quality tiers (tiers.ts and MODEL\_TIERS.md), The cost engine (engine.ts)

**Learned:** Model price lists change often, and a cheaper model isn't automatically a safe recommendation. We apply levers in a fixed order: model switch, routing, caching, batch, Meterline's 20%. Caching is priced on the model we'll actually use, not the one being replaced. Assumptions are visible numbers. We assume 80% of cacheable tokens hit the cache, and set the share of easy requests sent to a small model by task type.

**Stuck on:** On the engine side, a few tests failed because the routing lever changed the numbers I expected, so I had to isolate each lever in the tests. Some model tiers lack a public benchmark, so I marked them as judgment instead of guessing. The Actions tab showed "No workflows found", and the cause was that Windows had saved my CI file as `ci.yml.txt`. I found it with `git ls-files`, renamed it with `git mv`, and CI went green on the next push. 

**Tomorrow:** Build the workload input form with saved state, the AI intake that turns plain English into workload lines and checks the output against a schema (with a manual fallback), and the first deployment. Hold the third customer call. 



## Day 3 — 2026-12-23

**Hours worked:** 3.5

**Shipped today:** Workload form with saved state, plain-English intake with schema-checked output and a manual fallback, rate limit and daily spend cap on the LLM endpoint, a basic results page, 29 new tests (50 total). Held the third customer call.

**Learned:** The intake never trusts the model's answer. It checks the input length, rate limit and budget before calling the model, then validates the output with a schema and falls back to the manual form on any failure. I also learned that the model should only read numbers ("200k per day") and code should do the multiplying. From the customer calls, I learned that people often can't see their own bill, so the tool shouldn't need a spend figure.

**Stuck on:** The terminal looked frozen after `npm run dev`, but the server was simply running and waiting. I also wasn't sure at first how to unzip the files into the right folders. I fixed that with `Expand-Archive`.

**Tomorrow:** Results page design: headline numbers, lever chart, top-three comparison per workload, share link and preview image.



## Day 4 — 2026-12-24

**Hours worked:** 4

**Shipped today:** Live Gemini intake with a code check on every estimated value, redesigned results page with savings chart and ranked actions, shareable public reports with preview images, Supabase database, caching minimums and corrected prices in the cost engine, first drafts of GTM.md and UNIT_ECONOMICS.md.

**Learned:** A prompt rule only covers the cases you thought of. I told the model to flag guesses, using 'nightly' as the example, and it still missed 'overnight'. Now code checks the values against the user's text. Providers ignore repeated text below a minimum size, such as 1,024 tokens for OpenAI. A short prompt saves nothing, however often it repeats.

**Stuck on:** The AI intake kept failing on the live site. We suspected the request format, then the API key, and both were wrong. The Vercel log showed our schema had too many limits, so we removed them and let our own code check the values. A shared report showed a $6,221 saving that couldn't exist, because the prompt was too short to cache. We added each provider's minimum, and the same link now says 'already efficient'.

**Tomorrow:** Lead form, report email, price-drop signup, and rate limits and the spend cap moved into the database.



## Day 5 — 2026-12-25

**Hours worked:** 4

**Shipped today:** Save form with optional details, report email through Resend, price-drop signup, call request for high savings, homepage FAQ, and rate limits and the daily spend cap moved into the database. First drafts of the README, ARCHITECTURE, LANDING_COPY and METRICS.

**Learned:** A limit kept in memory isn't a real limit on Vercel. The site can run as several copies, each with its own count, and the count is lost on a restart. The database holds one shared count, and it reserves the money before the AI call, so visitors arriving together can't go past the cap. I also learned that Resend only delivers to my own address until we verify a domain.

**Stuck on:** I went to write RETRO.md and found that it didn't exist. I had assumed all the required files were in place. Checking the repo against the brief showed that several documents were still only on my laptop, and that three lines in CUSTOMER_CONVERSATIONS.md were out of date.

**Tomorrow:** Lighthouse on the live site, demo video, final price checks, and one last check of every required file against the brief.



## Day 6 — 2026-12-26

**Hours worked:** 1.5

**Shipped today:** Checked every price against the providers' own pages, and replaced models that Google and Mistral are retiring. Retired models can still be chosen, but are never recommended. Ran Lighthouse on the live site (99 performance, 100 accessibility, 100 best practices.) Recorded the demo video.

**Learned:** Prices can be right on Monday and wrong by Saturday. Our Mistral link had stopped working, and Gemini 4 Argon was gone from Google's page. Checking prices once isn't enough. Two providers had changed their models by the time I looked again. In a real product, I'd show the date prices were last checked and get an alert when a price page changes.

**Stuck on:** I checked Google's page and Gemini 4 Argon wasn't there. I saw Carbon at the same price and guessed it had been renamed, but couldn't confirm it. It turned out Google had retired Argon and was sending its requests to Carbon. We added Carbon to the calculator at the same price. I kept Argon, but marked it "being retired". People can still pick it and old shared links still open, but the site never recommends it.

**Tomorrow:** Submitted. Next is preparing for the code walkthrough.



## Assumptions

The brief says to make a reasonable assumption and write it down. These are ours.

- Day 1 is Monday 2026-12-21, the day the brief arrived.
- "A nightly job that tags 200k tickets" means 200,000 a night, so 6,000,000 a month. A month is 30 days.
- 80% of the repeated input is served from cache. The rest pays the cache-write price.
- The share of easy requests a small model can handle is set by task, from 10% (agentic) to 80% (classification), and halved for "must stay frontier".
- Two options within 5% of each other cost the same in practice, so we prefer the provider already in use.
- We use Google's announced 2027 prices already, because a saved report outlives the change.
- Where a provider publishes no minimum size for caching, we assume 1,024 tokens.
- Meterline's 20% comes off the bill after every other change, and is shown separately because it has to be bought.
- The intake uses Gemini's free tier, so visitors are told that Google may use their text.
- The app is called Stepdown. We have not checked trademarks.
- Limits: 8 AI requests, 20 share links and 5 saved reports an hour per visitor, 3 saved reports a day per email address, 90 emails a day in total. The AI helper stops at $2 a day by default and can never be set above $5.
- We have no booking link for Meterline, so people ask for a call by ticking a box, and it is stored with their details.
- The price-drop signup only collects addresses for now. Sending those emails is not automated.
