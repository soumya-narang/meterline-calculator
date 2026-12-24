import { clientIp } from "@/lib/client-ip";
import { saveReport } from "@/lib/db";
import { createGuards } from "@/lib/guards";
import { newReportId, parseReportLines } from "@/lib/reports";

/** Six full lines are about 2 KB, so anything near this size is not one of our reports. */
const MAX_BODY_CHARS = 10_000;

// Counted per server instance for now, like the intake limit. See src/lib/guards.ts.
const guards = createGuards({ maxPerWindow: 20, windowMs: 60 * 60 * 1000, dailyBudgetUsd: 0 });

function fail(status: number, message: string) {
  return Response.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  if (!guards.checkRate(clientIp(request)).ok) return fail(429, "You have made a lot of links already. Please try again in an hour.");

  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) return fail(413, "This report is too large to share.");
  let lines;
  try {
    lines = parseReportLines((JSON.parse(text) as { lines?: unknown } | null)?.lines);
  } catch {
    lines = null;
  }
  if (!lines) return fail(400, "Some workloads are incomplete. Please check the form and calculate again.");

  const id = newReportId();
  try {
    await saveReport(id, lines);
  } catch (err) {
    console.error("Saving a report failed:", err);
    return fail(503, "We could not create a link right now. Your results are still on this page.");
  }
  return Response.json({ ok: true, id });
}
