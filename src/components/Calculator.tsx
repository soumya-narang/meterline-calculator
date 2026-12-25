"use client";

import { useState } from "react";
import { FAILURE_MESSAGES, MAX_INPUT_CHARS, type IntakeResponse } from "@/lib/intake-shared";
import { MAX_LINES, lineProblems, newLine, type FormLine } from "@/lib/schema";
import { LineCard } from "./LineCard";
import { Results } from "./Results";
import { SaveReport } from "./SaveReport";
import { ShareReport } from "./ShareReport";
import { makeId } from "./format";
import { usePersistedState } from "./usePersistedState";

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

type Status = { phase: "idle" } | { phase: "loading" } | { phase: "done"; message: string } | { phase: "error"; message: string };

export function Calculator() {
  const [state, setState] = usePersistedState();
  const [status, setStatus] = useState<Status>({ phase: "idle" });
  const [showResults, setShowResults] = useState(false);

  const setLines = (update: (lines: FormLine[]) => FormLine[]) => setState((prev) => ({ ...prev, lines: update(prev.lines) }));

  const changeLine = (id: string, patch: Partial<FormLine>) => {
    setShowResults(false);
    setLines((lines) =>
      lines.map((l) => {
        if (l.id !== id) return l;
        // Editing a value means the user has checked it, so it is no longer "estimated".
        const touched = Object.keys(patch);
        return { ...l, ...patch, inferred: l.inferred.filter((k) => !touched.includes(k)) };
      }),
    );
  };

  const addLine = () => {
    setShowResults(false);
    setLines((lines) => (lines.length >= MAX_LINES ? lines : [...lines, newLine(makeId())]));
  };

  const removeLine = (id: string) => {
    setShowResults(false);
    setLines((lines) => lines.filter((l) => l.id !== id));
  };

  async function fillFromDescription() {
    setStatus({ phase: "loading" });
    setShowResults(false);
    let data: IntakeResponse;
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: state.description }),
        signal: AbortSignal.timeout(25_000),
      });
      data = (await res.json()) as IntakeResponse;
    } catch {
      data = { ok: false, code: "llm_failed", message: FAILURE_MESSAGES.llm_failed };
    }

    if (data.ok) {
      setLines(() => data.lines);
      setStatus({ phase: "done", message: `Found ${data.lines.length} workload${data.lines.length === 1 ? "" : "s"}. Please check every value below, especially the ones marked estimated.` });
    } else {
      // The manual form always works: make sure there is a line ready to fill in.
      setLines((lines) => (lines.length ? lines : [newLine(makeId())]));
      setStatus({ phase: "error", message: data.message });
    }
  }

  const problems = state.lines.flatMap(lineProblems);
  const canCalculate = state.lines.length > 0 && problems.length === 0;
  const tooLong = state.description.length > MAX_INPUT_CHARS;

  return (
    <div className="space-y-10">
      <section aria-labelledby="describe-heading" className="space-y-3">
        <h2 id="describe-heading" className="text-xl font-semibold">
          1. Describe your workload
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Optional. Write it in your own words and we will fill in the form for you to check. Or skip this and use the form directly.
        </p>
        <p id="description-privacy" className="text-sm text-zinc-600 dark:text-zinc-400">
          This text is sent to Google&apos;s Gemini API, and Google may use it to improve its products. Please leave out names, customer data and secrets.
        </p>
        <label htmlFor="description" className="sr-only">
          Describe how you use LLM APIs
        </label>
        <textarea
          id="description"
          rows={4}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-2 focus:outline-offset-1 focus:outline-accent dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          placeholder={EXAMPLE}
          value={state.description}
          aria-describedby="description-privacy description-count"
          onChange={(e) => setState((prev) => ({ ...prev, description: e.target.value }))}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p id="description-count" className={`text-xs ${tooLong ? "text-red-700 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
            {state.description.length} / {MAX_INPUT_CHARS} characters
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, description: EXAMPLE }))}
              className="rounded-md border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-100 focus:outline-2 focus:outline-accent dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Use an example
            </button>
            <button
              type="button"
              disabled={status.phase === "loading" || state.description.trim().length === 0 || tooLong}
              onClick={fillFromDescription}
              className="rounded-md bg-button px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover focus:outline-2 focus:outline-offset-2 focus:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status.phase === "loading" ? "Reading…" : state.lines.length ? "Fill the form (replaces the workloads below)" : "Fill the form for me"}
            </button>
          </div>
        </div>
        <div aria-live="polite" className="min-h-6 text-sm">
          {status.phase === "done" ? <p className="text-emerald-800 dark:text-emerald-300">{status.message}</p> : null}
          {status.phase === "error" ? <p className="text-amber-900 dark:text-amber-200">{status.message}</p> : null}
        </div>
      </section>

      <section aria-labelledby="lines-heading" className="space-y-4">
        <h2 id="lines-heading" className="text-xl font-semibold">
          2. Check your workloads
        </h2>
        {state.lines.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">No workloads yet. Describe them above, or add one by hand.</p>
        ) : null}
        {state.lines.map((line, i) => (
          <LineCard key={line.id} line={line} index={i} onChange={(patch) => changeLine(line.id, patch)} onRemove={() => removeLine(line.id)} />
        ))}
        <button
          type="button"
          onClick={addLine}
          disabled={state.lines.length >= MAX_LINES}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 focus:outline-2 focus:outline-accent disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          {state.lines.length === 0 ? "Add a workload by hand" : "Add another workload"}
        </button>
      </section>

      <section aria-labelledby="calc-heading" className="space-y-3">
        <h2 id="calc-heading" className="text-xl font-semibold">
          3. See your savings
        </h2>
        {problems.length > 0 && state.lines.length > 0 ? (
          <ul className="list-disc pl-5 text-sm text-amber-900 dark:text-amber-200">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : null}
        <button
          type="button"
          disabled={!canCalculate}
          onClick={() => setShowResults(true)}
          className="rounded-md bg-button px-5 py-2.5 font-medium text-white hover:bg-accent-hover focus:outline-2 focus:outline-offset-2 focus:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          Calculate savings
        </button>
      </section>

      {showResults && canCalculate ? (
        <div>
          <Results lines={state.lines} />
          <SaveReport lines={state.lines} />
          <ShareReport lines={state.lines} />
        </div>
      ) : null}
    </div>
  );
}
