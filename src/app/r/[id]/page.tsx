import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Results } from "@/components/Results";
import { SITE_NAME } from "@/lib/site";
import { getReport } from "./report";

/** Each report is loaded on demand, so this page may wait for the database instead of showing a placeholder. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const report = await getReport((await params).id);
  if (!report) return { title: `Report not found | ${SITE_NAME}` };
  const title = report.efficient ? "This LLM setup is already efficient" : `This LLM setup could save ${report.yearly} a year`;
  const description = "See which models and pricing options make the difference, then check your own stack. Free, no sign-up.";
  return {
    title: `${title} | ${SITE_NAME}`,
    description,
    openGraph: { title, description, type: "article", siteName: SITE_NAME },
    twitter: { card: "summary_large_image", title, description },
    // Anyone with the link can open a report, but it should not turn up in search results.
    robots: { index: false },
  };
}

function CheckYours({ children }: { children: string }) {
  return (
    <Link href="/" className="inline-block rounded-md bg-button px-5 py-3 font-medium text-white hover:bg-accent-hover focus:outline-2 focus:outline-offset-2 focus:outline-accent">
      {children}
    </Link>
  );
}

export default async function ReportPage({ params }: PageProps<"/r/[id]">) {
  const report = await getReport((await params).id);
  if (!report) notFound();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Shared LLM cost report</h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">Someone ran their workloads through {SITE_NAME}. Prices are today&apos;s.</p>
        </div>
        <CheckYours>Check your own costs</CheckYours>
      </header>
      <Results lines={report.lines} shared />
      <aside className="mt-14 rounded-2xl border border-zinc-200 p-6 sm:p-9 dark:border-zinc-800">
        <h2 className="text-2xl font-semibold tracking-tight">What would your bill look like?</h2>
        <p className="mb-5 mt-2 max-w-prose text-zinc-600 dark:text-zinc-400">Describe your workloads in a sentence or two and get the same breakdown. It is free, with no sign-up.</p>
        <CheckYours>Check your own costs</CheckYours>
      </aside>
    </main>
  );
}
