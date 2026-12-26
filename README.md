# Stepdown

Stepdown is a free calculator that shows engineers and founders what they could save on LLM API costs. Describe your workloads in plain English, check the numbers, and see which cheaper model, caching, batch pricing or routing would help. It was built for Meterline, which sells discounted LLM capacity, and it says so when there is nothing to save.

**Live site:** https://meterline-calculator-six.vercel.app

**Demo video:** https://youtu.be/R-dJcPpMsqk

![Results page with the yearly saving and a chart of each change](docs/screenshots/results.png)

| Describe and check | Options for each workload | On a phone |
|---|---|---|
| ![Form with estimated values marked](docs/screenshots/form.png) | ![Three model options with price, tier and trade-off](docs/screenshots/options.png) | ![Shared report on a phone](docs/screenshots/shared-mobile.png) |

## Quick start
You need Node 22.12 or newer.

```bash
git clone https://github.com/soumya-narang/meterline-calculator.git
cd meterline-calculator
npm install
npm run dev        # http://localhost:3000
```

The calculator works with no keys at all. To turn on the rest, copy `.env.example` to `.env.local` and fill in what you need:

| Variable | Needed for | Notes |
|---|---|---|
| `GEMINI_API_KEY` | Plain-English intake | Free from Google AI Studio |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Sharing, saving, and limits | Use the `sb_secret_` key. Server only |
| `RESEND_API_KEY` | Report email | |
| `EMAIL_FROM` | Sending to anyone | An address on a domain you verified in Resend |
| `DAILY_LLM_BUDGET_USD` | Optional | Default 2, never above 5 |
| `INTAKE_MODEL` | Optional | Default `gemini-3.5-flash-lite` |
| `INTAKE_ENABLED` | Optional | Set to `false` to switch the AI off |

**Database:** in Supabase's SQL Editor, run `supabase/schema.sql`, then `supabase/limits-and-leads.sql`.

**Deploy:** import the repo in Vercel, add the variables above, and deploy. Every push to `main` deploys again.

**Checks:** `npm run lint`, `npm run typecheck`, `npm test`. CI runs all three on every push.

**Lighthouse** (live homepage, mobile, 2026-12-26): Performance 99, Accessibility 100, Best Practices 100, SEO 100.

## Decisions
1. **The LLM reads, code calculates and checks.** The model turns text into fields, and never works out a total or a price. It also forgets to admit some guesses, so code looks for each value in the visitor's own words. The cost is that some correct values get marked "estimated". We preferred an extra glance to a hidden guess.
2. **Savings are applied in a fixed order.** Cheaper model, routing, caching, batch, then Meterline, each priced on the model left after the step before. This makes later savings look small, but adding them separately would count the same dollar twice.
3. **Shared reports store the workload, not the result.** Old links pick up corrected prices. This paid off: one report claimed a $6,221 saving from caching a prompt too short to cache, and the same link now says "already efficient". The cost is that a number can change after someone shared it.
4. **No evidence, no recommendation.** An early version suggested Mistral Large 3 for a 95% saving. We had no benchmark for it, so it is now unrated and never recommended. We may miss a real bargain, but we can defend what we do suggest.
5. **If we cannot count the money, we do not spend it.** Limits live in the database, and the AI helper turns off when the database cannot be reached. That gives up some uptime, but the manual form always works.

## Known limits
- **Email** only reaches other people once a sending domain is verified in Resend. Until then the page says the email could not be sent and shows the link instead.
- **Price-drop alerts** are collected but not sent automatically.
- **Gemini 3.8 Flash** is priced at Google's announced rate from 1 January 2027. Until then the real price is half.
- **Model lists change fast.** In the week we built this, two providers' lists no longer matched ours. Prices were last checked on 2026-12-26 and do not update themselves.
- **Long prompts** cost more on some models. The engine does not include those higher rates.

## More
[Architecture](ARCHITECTURE.md) · [Prices and sources](PRICING_SOURCES.md) · [Quality tiers](MODEL_TIERS.md) · [Prompts](PROMPTS.md) · [Tests](TESTS.md) · [Build log](BUILD_LOG.md) · [Go-to-market](GTM.md) · [Unit economics](UNIT_ECONOMICS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md) · [Landing copy](LANDING_COPY.md) · [Metrics](METRICS.md) · [Retro](RETRO.md)
