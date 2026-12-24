# Go-to-market

## Who it is for
An engineering or platform lead at a growth-stage company (Series A or B, roughly 30 to 150 people) whose job includes explaining the LLM API bill. In our calls this was C.: they review usage, had watched costs rise, and wanted "a ranked list of possible changes". A. guessed at the spend and B. never sees the invoice. They can use the tool, but they would not sign a contract.

One gap we should admit: C. spends in the low thousands a month. Meterline earns little at that size (see UNIT_ECONOMICS.md), so the best buyer is C.'s job at a company spending $5,000 or more.

## The moment they need it
Something made the bill visible. A feature got popular, or each request started carrying more context, which is what happened to C. Then finance asks why the line is growing. They search for "reduce OpenAI API cost", "LLM cost calculator", "prompt caching savings" or "cheaper model than" plus the name of the one they use.

## Where they are online
- **Hacker News**, for launches and arguments about infrastructure cost.
- **r/LLMDevs**, where people building on LLM APIs ask for help. It limits self-promotion, so we ask the moderators first.
- **Latent Space**, a newsletter, podcast and Discord for AI engineers.
- **FinOps Foundation Slack**, where people who own cloud and AI spend talk. It is pitch-free, so we answer questions there and do not post links.

## First 100 users in 30 days, no paid budget
"User" means someone who finished a report. These are targets, not forecasts.

| When | What we do | Users |
|---|---|---|
| Days 1–5 | Send it to A., B. and C. Ask each to run one real workload and pass it to two colleagues | 10 |
| Days 3–14 | Find 60 public posts where someone asks how to cut LLM cost, and reply to each with a report made from the numbers in their post | 15 |
| Day 9 | Show HN. It suits the rules: people can try it without signing up. We stay in the thread all day | 40 |
| Days 12–20 | A post on r/LLMDevs about what we got wrong: we counted caching savings on prompts too short to cache | 15 |
| Days 15–30 | Answer cost questions in the Latent Space Discord, with a worked report when it helps | 10 |
| Days 10–30 | Shared reports. Each one shows the saving in its preview and ends with "Check your own costs" | 10 |

The honest result is part of the pitch. A tool that says "your setup is already efficient" is one an engineer will forward.

## A channel only Meterline has
The calculator has to guess how many requests are easy and how much of a prompt repeats. Meterline's gateway can measure both. So Meterline can offer a prospect a **measured report**: send one week of traffic through the gateway, and the same report comes back with real shares instead of our assumptions. No calculator site can copy that, because none of them sees the traffic. It also puts the prospect on the gateway before any contract.

## What a good first week looks like
- 500 visitors and 150 finished reports (30%)
- 15 shared links (10% of reports)
- 15 email addresses (10%)
- 8 reports where the bill is still above $5,000 a month after our changes
- 1 call booked

If reports get finished but nobody shares them, the results page is not good enough. If people leave before finishing, the form is too hard. We would fix those before looking for more traffic.
