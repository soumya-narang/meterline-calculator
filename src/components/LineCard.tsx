"use client";

import { MODELS, PROVIDER_NAMES, type Provider } from "@/lib/models";
import type { FieldKey, FormLine } from "@/lib/schema";
import { MAX_REQUESTS_PER_MONTH, MAX_TOKENS } from "@/lib/schema";

const TASK_OPTIONS = [
  ["chat", "Chat assistant"],
  ["classification", "Classification / extraction"],
  ["summarisation", "Summarisation"],
  ["code", "Code generation"],
  ["rag", "RAG / Q&A over documents"],
  ["agentic", "Agentic / multi-step"],
] as const;

const QUALITY_OPTIONS = [
  ["frontier", "Must stay frontier"],
  ["good_enough", "Good enough is fine"],
  ["cheapest", "Cheapest that works"],
] as const;

const PROVIDERS = Object.keys(PROVIDER_NAMES) as Provider[];

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-2 focus:outline-offset-1 focus:outline-accent dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

function Estimated({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
      Estimated, please check
    </span>
  );
}

interface FieldProps {
  line: FormLine;
  field: FieldKey;
  label: string;
  hint?: string;
  children: (id: string) => React.ReactNode;
}

function Field({ line, field, label, hint, children }: FieldProps) {
  const id = `${line.id}-${field}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-zinc-800 dark:text-zinc-200">
        {label}
        <Estimated show={line.inferred.includes(field)} />
      </label>
      {children(id)}
      {hint ? <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p> : null}
    </div>
  );
}

function NumberInput({ id, value, max, onChange }: { id: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={0}
      max={max}
      className={inputClass}
      value={value || ""}
      placeholder="0"
      onChange={(e) => onChange(Math.min(max, Math.max(0, Number(e.target.value) || 0)))}
    />
  );
}

/** Shares are stored as 0..1 and shown as 0..100. */
function PercentInput({ id, value, onChange }: { id: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={100}
        className={inputClass}
        value={Math.round(value * 100) || ""}
        placeholder="0"
        onChange={(e) => onChange(Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100)}
      />
      <span className="text-sm text-zinc-500">%</span>
    </div>
  );
}

interface Props {
  line: FormLine;
  index: number;
  onChange: (patch: Partial<FormLine>) => void;
  onRemove: () => void;
}

export function LineCard({ line, index, onChange, onRemove }: Props) {
  return (
    <fieldset className="rounded-xl border border-zinc-200 p-4 sm:p-5 dark:border-zinc-800">
      <legend className="px-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Workload {index + 1}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${line.id}-label`} className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            Name
          </label>
          <input
            id={`${line.id}-label`}
            type="text"
            maxLength={60}
            className={inputClass}
            value={line.label}
            placeholder="e.g. Support chatbot"
            onChange={(e) => onChange({ label: e.target.value })}
          />
        </div>

        <div className="sm:col-span-2">
          <Field line={line} field="modelId" label="Model you use today">
            {(id) => (
              <select id={id} className={inputClass} value={line.modelId} onChange={(e) => onChange({ modelId: e.target.value })}>
                <option value="">Choose a model…</option>
                {PROVIDERS.map((p) => (
                  <optgroup key={p} label={PROVIDER_NAMES[p]}>
                    {MODELS.filter((m) => m.provider === p).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}{m.retired ? " (being retired)" : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field line={line} field="requestsPerMonth" label="Requests per month">
          {(id) => <NumberInput id={id} value={line.requestsPerMonth} max={MAX_REQUESTS_PER_MONTH} onChange={(v) => onChange({ requestsPerMonth: v })} />}
        </Field>
        <Field line={line} field="task" label="Task type">
          {(id) => (
            <select id={id} className={inputClass} value={line.task} onChange={(e) => onChange({ task: e.target.value as FormLine["task"] })}>
              {TASK_OPTIONS.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field line={line} field="inputTokens" label="Average input tokens per request" hint="Your prompt, context and history. About 750 words is 1,000 tokens.">
          {(id) => <NumberInput id={id} value={line.inputTokens} max={MAX_TOKENS} onChange={(v) => onChange({ inputTokens: v })} />}
        </Field>
        <Field line={line} field="outputTokens" label="Average output tokens per request">
          {(id) => <NumberInput id={id} value={line.outputTokens} max={MAX_TOKENS} onChange={(v) => onChange({ outputTokens: v })} />}
        </Field>

        <div className="sm:col-span-2">
          <Field line={line} field="quality" label="Quality requirement">
            {(id) => (
              <select id={id} className={inputClass} value={line.quality} onChange={(e) => onChange({ quality: e.target.value as FormLine["quality"] })}>
                {QUALITY_OPTIONS.map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field line={line} field="repeatedPrefixShare" label="Input that repeats every request" hint="System prompt and shared context. Used for caching.">
          {(id) => <PercentInput id={id} value={line.repeatedPrefixShare} onChange={(v) => onChange({ repeatedPrefixShare: v })} />}
        </Field>
        <Field line={line} field="batchableShare" label="Requests that can wait up to 24 hours" hint="Overnight or background jobs. Used for batch pricing.">
          {(id) => <PercentInput id={id} value={line.batchableShare} onChange={(v) => onChange({ batchableShare: v })} />}
        </Field>
      </div>

      <div className="mt-4 flex justify-end">
        <button type="button" onClick={onRemove} className="rounded-md px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 focus:outline-2 focus:outline-red-600 dark:text-red-400 dark:hover:bg-red-950">
          Remove this workload
        </button>
      </div>
    </fieldset>
  );
}
