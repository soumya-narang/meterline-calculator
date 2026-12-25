/** Questions people ask before they trust a number. The same text is in LANDING_COPY.md. */
const QUESTIONS: Array<[question: string, answer: string]> = [
  [
    "How accurate is this?",
    "The arithmetic is exact for the numbers in the form. The inputs are the weak part: token counts are often estimates, and the share of easy requests is our assumption. Quality tiers come from public benchmarks, and some are judgment calls. Test on your own examples before you switch anything.",
  ],
  [
    "Is my data stored?",
    "Not while you only calculate: that happens in your browser. If you share or save a report, we store the workload so the link works. If you give us your email, we store it with any company, role and spend you add, in a separate private table.",
  ],
  [
    "What happens to the text I type in the description box?",
    "It goes to Google's Gemini API to fill in the form, and Google may use it to improve its products. We do not save it on our servers. If you would rather not send it, fill in the form by hand.",
  ],
  [
    "Who can see a shared report?",
    "Anyone with the link. They see workload names, models, volumes and savings. They never see your email or company.",
  ],
  [
    "What does Meterline get out of this?",
    "Meterline sells committed-use API capacity at a discount, and hopes some people with large bills will want a call. We show its 20% separately from the savings you can make by yourself, and we tell you when there is nothing to save.",
  ],
];

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="mt-20">
      <h2 id="faq-heading" className="text-xl font-semibold">
        Questions
      </h2>
      <div className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {QUESTIONS.map(([question, answer]) => (
          <details key={question} className="py-4">
            <summary className="cursor-pointer font-medium focus:outline-2 focus:outline-offset-2 focus:outline-accent">{question}</summary>
            <p className="mt-2 max-w-prose text-zinc-700 dark:text-zinc-300">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
