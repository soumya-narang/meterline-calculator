# Customer conversations

Three short calls (10–15 minutes) with people whose teams pay for LLM APIs, held on 22–23 December 2026. Quotes are taken word for word from my notes of each call. Spend figures are what each person told me, not figures I checked.

## Conversation 1: A., software engineer on an internal tools team, growth-stage company
**Monthly LLM spend:** "somewhere in the hundreds" (their guess; they had not checked recently)

**What they use it for:** Two internal tools, one that summarises support tickets (used more) and one that drafts notes for the team.

**Direct quotes**
- "We started with a capable model because we wanted to get the feature working."
- "We have a repeated system prompt, so caching might be relevant. The ticket summaries also don't need to happen instantly."
- "I'd want to test it on examples from our own tickets and compare the results. Saving money is useful, but not if the summaries get noticeably worse."
- "A quick way to compare options and see what assumptions the cost estimate is based on."

**Most surprising:** They had already spotted, without prompting, that caching and batch both fit their ticket summariser, yet had never measured either. The gap is not awareness, it is that nobody has the time to check.

**What it changed:** I added a "Test before you switch" note under every model-switch recommendation, telling the reader to run about 50 of their own examples through both models, and I made the assumptions panel open by default instead of hidden. Both were built on 23 December.

## Conversation 2: B., product engineer building API-powered features, early-stage startup
**Monthly LLM spend:** Unknown to them. They do not see the invoices and would not guess.

**What they use it for:** Product features: extracting information from documents, and helping users draft responses.

**Direct quotes**
- "I don't see the invoices, so I can't give you a reliable number."
- "Time and confidence. We need to check edge cases, not just whether a few examples look okay."
- "The assumptions—how many tokens, how many requests, and which price you're using."
- "The document extraction runs in the background, so it doesn't need to be as fast as the drafting feature. Those probably shouldn't be treated the same way."

**Most surprising:** The person who knows the features best cannot see what they cost. That is the reverse of what I assumed when I designed the form.

**What it changed:** The tool never needs a dollar figure to work: it starts from requests and token counts, and the spend question on the email form will be optional with an "I don't know" choice (planned for Day 5). It also confirmed that each workload keeps its own "can wait 24 hours" share rather than one setting for the whole app. Their idea of helping a team build a small comparison set is on the list for the optional live spot-check feature, not built.

## Conversation 3: C., engineering and platform lead responsible for monitoring API usage, growth-stage company
**Monthly LLM spend:** "in the low thousands per month across our API usage", across more than one feature.

**What they use it for:** Reviewing provider usage and explaining what drives the bill. Costs rose on a feature that sends long context.

**Direct quotes**
- "The feature became more popular, and each request also started including more reference material."
- "Some of it was repeated, especially the instructions and shared reference content. We haven't quantified exactly how much could be cached."
- "It would need to show where the estimate came from, keep different workloads separate, and avoid claiming the same request can save money from multiple changes at once."
- "A ranked list of possible changes, with estimated savings and a note about what we'd need to test."

**Most surprising:** Without being told how the cost engine works, they described its hardest rule, no double-counting, as the thing that would make the tool trustworthy rather than "another calculator".

**What it changed:** It confirmed the engine's fixed lever order and the test that proves levers add up exactly. On the results page I now list each lever's contribution in the order applied. A ranked "what to test first" list, sorted by saving, is planned for Day 4.
