"use client";

import { useState, type FormEvent } from "react";
import { EFFICIENT_BELOW_USD, METERLINE_FROM_USD } from "@/lib/advice";
import { SPEND_BANDS } from "@/lib/leads";
import { analyzeWorkload } from "@/lib/engine";
import { toWorkloadLine, type FormLine } from "@/lib/schema";

type State = { phase: "idle" | "saving" } | { phase: "saved"; id: string; emailed: boolean; email: string; wantsCall: boolean } | { phase: "error"; message: string };

const FAILED = "We could not save this right now. Your results are still on this page.";
const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2.5 text-zinc-900 focus:outline-2 focus:outline-offset-1 focus:outline-accent dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
const labelClass = "mb-1 block text-sm font-medium";

export function SaveReport({ lines }: { lines: FormLine[] }) {
  const [state, setState] = useState<State>({ phase: "idle" });
  const result = analyzeWorkload(lines.map(toWorkloadLine));
  const efficient = result.selfServeSavingsMonthly < EFFICIENT_BELOW_USD;
  const offerCall = result.totalSavingsMonthly > METERLINE_FROM_USD;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const wantsCall = form.get("wantsCall") === "on";
    setState({ phase: "saving" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), wantsCall, kind: efficient ? "price_drop" : "report", lines }),
        signal: AbortSignal.timeout(30_000),
      });
      const data = (await res.json()) as { ok: true; id: string; emailed: boolean } | { ok: false; message: string };
      setState(data.ok ? { phase: "saved", id: data.id, emailed: data.emailed, email, wantsCall } : { phase: "error", message: data.message });
    } catch {
      setState({ phase: "error", message: FAILED });
    }
  }

  return (
    <section id="save" aria-labelledby="save-heading" className="mt-12 scroll-mt-6 rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
      <h2 id="save-heading" className="text-xl font-semibold">
        {efficient ? "Tell me when prices drop for my stack" : "Save this report"}
      </h2>
      <div aria-live="polite">
        {state.phase === "saved" ? (
          <div className="mt-3 max-w-prose space-y-3">
            <p>
              {state.emailed
                ? `Saved. We sent the link to ${state.email}.`
                : "Saved, but we could not send the email. Please copy your link from here instead."}{" "}
              {state.wantsCall ? "Meterline will write to you about a call." : ""}
            </p>
            <a href={`/r/${state.id}`} target="_blank" rel="noopener" className="font-medium text-accent underline underline-offset-4">
              Open your report
            </a>
          </div>
        ) : null}
      </div>
      {state.phase !== "saved" ? (
        <form onSubmit={submit} className="mt-2 space-y-4">
          <p className="max-w-prose text-zinc-600 dark:text-zinc-400">
            {efficient
              ? "Nothing to change today. Leave your email and we will write if a price change means you could pay less."
              : "We will email you a link, so you can come back to it or forward it."}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="lead-email" className={labelClass}>
                Email
              </label>
              <input id="lead-email" name="email" type="email" required maxLength={254} autoComplete="email" className={inputClass} />
            </div>
            <div>
              <label htmlFor="lead-company" className={labelClass}>
                Company (optional)
              </label>
              <input id="lead-company" name="company" maxLength={100} autoComplete="organization" className={inputClass} />
            </div>
            <div>
              <label htmlFor="lead-role" className={labelClass}>
                Role (optional)
              </label>
              <input id="lead-role" name="role" maxLength={100} autoComplete="organization-title" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="lead-spend" className={labelClass}>
                Monthly LLM spend (optional)
              </label>
              <select id="lead-spend" name="spendBand" defaultValue="" className={inputClass}>
                <option value="">Choose one…</option>
                {Object.entries(SPEND_BANDS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div hidden>
            <label htmlFor="lead-website">Leave this empty</label>
            <input id="lead-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {offerCall ? (
            <label className="flex items-start gap-3">
              <input name="wantsCall" type="checkbox" className="mt-1 size-4 accent-button" />
              <span>I would like a call with Meterline about committed-use pricing</span>
            </label>
          ) : null}
          <button
            type="submit"
            disabled={state.phase === "saving"}
            className="rounded-md bg-button px-5 py-2.5 font-medium text-white hover:bg-accent-hover focus:outline-2 focus:outline-offset-2 focus:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            {state.phase === "saving" ? "Saving…" : efficient ? "Tell me when prices drop" : "Email me this report"}
          </button>
          <p className="max-w-prose text-sm text-zinc-600 dark:text-zinc-400">
            We store your details and this workload. Meterline may contact you about it. Your email and company never appear on the public report.
          </p>
          {state.phase === "error" ? (
            <p role="alert" className="text-sm text-amber-900 dark:text-amber-200">
              {state.message}
            </p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
