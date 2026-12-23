import { Calculator } from "@/components/Calculator";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-10">
        <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Free, no sign-up</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Are you overpaying for LLM APIs?</h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Describe your workload and see what a cheaper model, prompt caching, batch pricing or routing could save, with the assumptions shown.
        </p>
      </header>
      <Calculator />
    </main>
  );
}
