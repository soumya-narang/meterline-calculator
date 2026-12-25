Retro

===

## 1\. The hardest bug we hit, and how we found it

The AI helper worked in tests but failed on the live site. Every time I described a workload, the page said the helper was unavailable and showed the manual form.



My first suspicion was the request format, because I had just switched to Gemini. I changed it and redeployed, and got the same message. Next I suspected the API key, because that was the part I had set up by hand in Vercel. That was wrong too.



What cracked it was opening the Vercel log instead of guessing again. Gemini was returning HTTP 400 and saying our schema had "too many states for serving". The schema carried limits on every number and list. Gemini could not handle that many, so it rejected every request before reading the text.



We stopped sending the limits to Gemini and kept them in our own code, which still checks each answer. It worked on the next try.



The fallback form did its job, but it also hid the real error from me. Next time I will read the log before I form a theory.



## 2\. A decision we reversed during the week, and what changed our mind

On Day 3 I built the plain-English helper on Claude Haiku. It was cheap, and our own quality tiers said a small model was enough for reading a few numbers out of a paragraph.



On Day 4, before the first live run, I switched it to Gemini. The reason was money, not quality. The page is public and has no login, so every visitor spends from my key. Gemini has a free tier, so a busy day costs nothing.



The switch was not free in other ways. Google may use text sent on the free tier, so the page has to tell visitors that. Gemini also rejected the schema I had written, which cost me part of Day 4 to track down.



The code change itself was small, because only one file talks to the AI provider. I would make the same choice again for a demo. For a paying customer I would go back to a paid key, because they should not have to give up their text to use the tool.



## 3\. How our intake prompt evolved

The first live prompt told the model to list every field it had guessed. I tested it with the brief's own example, which mentions "a nightly job that tags 200k tickets". It read the job as 200,000 a day and fully able to wait, which was reasonable, but it did not mark either value as a guess.



So we added a rule: a value worked out from a hint is still a guess, with "nightly" as the example. Then I tried "an overnight report generator". The model made the same mistake again. It had learned the word in the example, not the idea behind it.



GPT-3.5 was worse. It is not in our catalog, so the model picked GPT-6 Luna and said nothing. The report would have priced a model I never named.



We stopped fixing this with wording. Now code looks for each value in the user's own text, and marks it "Estimated, please check" if it is not there. The prompt still asks, but the code decides.



## 4\. How we used AI coding tools

I used Claude throughout, and it wrote most of the code and the first drafts of several documents. I held the three customer calls, set up Vercel and Supabase, ran the checks, and tested every feature on the live site. I also spent time reading the cost engine until I could explain it.



It was most useful for turning a clear rule into code with tests, and for explaining errors I had not seen before.



It was wrong about caching. The engine it wrote gave a saving to any repeated text, and all the tests passed. Then a shared report showed a $6,221 saving that could not exist, because the prompt was too short for the provider to cache at all. We added each provider's minimum size, and the same link now says "already efficient".



The tests had only checked that the code matched our idea of caching, not that the idea was right. Now I check a surprising number against the provider's own page before I trust it.



## 5\. Self-rating

* **Discipline:** 8.5/10. I committed on all planned days and logged my hours, but some log entries were edited after I first pushed them.
* **Code quality:** 9/10. The cost engine is separate from the page and well tested
* **Design sense:** 8/10. The results page leads with the saving and explains each step. I reacted to designs more than I started them.
* **Problem-solving:** 8/10. We fixed the Gemini failure, but only after two wrong guesses.
* **Product thinking:** 8.5/10. One person I interviewed could not see their own invoices, so the tool never needs a spend figure. That came from a call, not from me.

