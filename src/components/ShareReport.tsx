"use client";

import { useState } from "react";
import type { FormLine } from "@/lib/schema";

type State = { phase: "idle" } | { phase: "saving" } | { phase: "ready"; url: string; copied: boolean } | { phase: "error"; message: string };

const FAILED = "We could not create a link right now. Your results are still on this page.";
const buttonClass =
  "rounded-md bg-button px-5 py-2.5 font-medium text-white hover:bg-accent-hover focus:outline-2 focus:outline-offset-2 focus:outline-accent disabled:cursor-not-allowed disabled:opacity-50";

export function ShareReport({ lines }: { lines: FormLine[] }) {
  const [state, setState] = useState<State>({ phase: "idle" });

  async function create() {
    setState({ phase: "saving" });
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await res.json()) as { ok: true; id: string } | { ok: false; message: string };
      setState(data.ok ? { phase: "ready", url: `${window.location.origin}/r/${data.id}`, copied: false } : { phase: "error", message: data.message });
    } catch {
      setState({ phase: "error", message: FAILED });
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setState({ phase: "ready", url, copied: true });
    } catch {
      // Clipboard blocked: the link is in a text box, so it can still be copied by hand.
    }
  }

  return (
    <section aria-labelledby="share-heading" className="mt-12 rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
      <h2 id="share-heading" className="text-xl font-semibold">
        Share this report
      </h2>
      <p className="mt-1 max-w-prose text-zinc-600 dark:text-zinc-400">
        Get a public link to send to your team. Anyone with it can see your workload names, models, volumes and savings, so rename anything private first.
      </p>
      <div aria-live="polite" className="mt-4">
        {state.phase === "ready" ? (
          <div className="flex flex-wrap items-center gap-3">
            <input
              readOnly
              aria-label="Link to your report"
              value={state.url}
              onFocus={(e) => e.target.select()}
              className="min-w-0 flex-1 basis-64 rounded-md border border-zinc-300 bg-transparent px-3 py-2.5 text-sm dark:border-zinc-700"
            />
            <button type="button" className={buttonClass} onClick={() => copy(state.url)}>
              {state.copied ? "Copied" : "Copy link"}
            </button>
            <a href={state.url} target="_blank" rel="noopener" className="py-2 font-medium text-accent underline underline-offset-4">
              Open report
            </a>
            <a
              href={`https://x.com/intent/post?text=${encodeURIComponent("I checked what our LLM API bill could be:")}&url=${encodeURIComponent(state.url)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 font-medium text-accent underline underline-offset-4"
            >
              Post on X
            </a>
          </div>
        ) : (
          <button type="button" className={buttonClass} disabled={state.phase === "saving"} onClick={create}>
            {state.phase === "saving" ? "Creating…" : "Create a link"}
          </button>
        )}
        {state.phase === "error" ? <p className="mt-3 text-sm text-amber-900 dark:text-amber-200">{state.message}</p> : null}
      </div>
    </section>
  );
}
