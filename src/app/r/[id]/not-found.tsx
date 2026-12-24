import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">We could not find that report</h1>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">Check that the whole link was copied. You can also make a new report in a minute.</p>
      <Link href="/" className="mt-6 inline-block rounded-md bg-button px-5 py-3 font-medium text-white hover:bg-accent-hover">
        Check your own costs
      </Link>
    </main>
  );
}
