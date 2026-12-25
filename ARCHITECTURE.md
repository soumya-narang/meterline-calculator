# Architecture

## System diagram
```mermaid
flowchart TB
  subgraph Browser
    FORM["Form and review step<br/>(saved in localStorage)"]
    ENGINE["Cost engine<br/>(plain TypeScript, no network)"]
    RESULTS["Results page"]
    FORM --> ENGINE --> RESULTS
  end
  subgraph Vercel["Vercel: Next.js server"]
    INTAKE["POST /api/intake"]
    REPORTS["POST /api/reports"]
    LEADS["POST /api/leads"]
    PAGE["/r/[id] page and preview image<br/>(runs the same engine)"]
  end
  DB[("Supabase Postgres<br/>reports, leads, rate_hits, llm_spend")]
  GEMINI["Gemini API"]
  RESEND["Resend"]
  FORM -- "plain English" --> INTAKE
  INTAKE -- "check limits, reserve cost" --> DB
  INTAKE --> GEMINI
  INTAKE -- "checked form lines" --> FORM
  RESULTS --> REPORTS --> DB
  RESULTS --> LEADS --> DB
  LEADS --> RESEND
  DB --> PAGE
```

## From plain English to a report
1. The visitor describes their workload. `/api/intake` checks the length, then the rate limit, then sets aside the worst-case cost of the call. Nothing is spent before all three pass.
2. Gemini returns JSON that follows a schema. It only reads: volumes come back as "200,000 per day", never as a monthly total it worked out.
3. `schema.ts` validates the answer with zod, and code does the multiplication.
4. `stated.ts` looks for each value in the visitor's own text. Anything it cannot find is marked "Estimated, please check".
5. The visitor reviews and edits the form. **No cost is calculated before this step.**
6. `engine.ts` calculates in the browser, using prices from `models.ts` and quality tiers from `tiers.ts`.
7. Sharing or saving sends only the workload. The server stores it and works out the savings again. It never trusts a total sent by a browser.
8. `/r/[id]` loads the workload and runs the same engine, so a price correction reaches old links too.

If any part of steps 1 to 4 fails, the visitor gets a clear message and the manual form. The calculator works with the AI switched off.

## Why this stack
- **Next.js and TypeScript.** The page, the endpoints, the shared report and its preview image live in one project. The engine is one file that runs in both the browser and on the server, so the two can never disagree.
- **Supabase Postgres.** The spend cap needs a counter that many servers can update safely at once. A Postgres row does that in one statement. We call its REST API directly, because six calls do not need a client library.
- **Gemini 3.5 Flash-Lite.** Extraction is a small task, so we follow our own advice and use a small model. Its free tier also cannot bill us. The cost is privacy: Google may use the text, and we say so beside the box.
- **Resend.** One HTTP call sends an email.

## Keeping LLM cost and latency bounded
| Limit | Value | Why |
|---|---|---|
| Input length | 1,500 characters | Caps the cost of a call |
| Output | 3,000 tokens, including thinking | A runaway answer costs less than one cent |
| Timeout | 20 seconds | Then the manual form takes over |
| Per visitor | 8 calls an hour | Enough to try again a few times |
| Per day, everyone | $2 by default, never above $5 | The $5 limit is in the code and again in the SQL |

A per-visitor limit cannot protect the budget alone, because an attacker can use many addresses. The daily cap can. Each call reserves its worst case, about $0.008, before it starts. `reserve_spend` adds that amount only if the total stays under the cap, in a single SQL statement, so simultaneous calls cannot both take the last cent. We sent 60 reservations of $0.10 at once against a $2 cap, and exactly 20 were accepted. After the call, the real cost replaces the reservation. A failed call keeps its reservation, because it may have been billed.

If the database cannot be reached, the AI helper turns itself off. If we cannot count the money, we do not spend it.

Rate limits store a scrambled IP address, never the address itself.

## At 10,000 reports a day
- **The spend cap would break first.** An intake call costs about $0.002 at paid prices, so 10,000 is roughly $20 a day, four times the cap. We would cache answers for repeated descriptions, such as our own example, and raise the cap on purpose.
- **Email is next.** Resend's free plan allows 100 a day. We would pay for a plan and send from a queue, so a slow provider does not hold up the form.
- **Old rate-limit rows** are deleted on every request today. That should be a scheduled job.
- **Reports would grow without end.** We would delete ones nobody has opened for a year.
- **Preview images** are drawn on request. We would store each one after the first time.
- **The calculator needs no change**, because it runs in the visitor's browser.
- **Monitoring.** Today we read logs by hand. We would need alerts for failed AI calls, failed emails and the cap being reached.
