import { clientIp } from "@/lib/client-ip";
import { saveReport, takeHit } from "@/lib/db";
import { newReportId, parseReportLines } from "@/lib/reports";

/** Six full lines are about 2 KB, so anything near this size is not one of our reports. */
const MAX_BODY_CHARS = 10_000;

/** Links one visitor can create per hour. */
const MAX_PER_IP = 20;

function fail(status: number, message: string) {
  return Response.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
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
    if ((await takeHit("report", clientIp(request), MAX_PER_IP, 60 * 60)) > 0) {
      return fail(429, "You have made a lot of links already. Please try again in an hour.");
    }
    await saveReport(id, lines);
  } catch (err) {
    console.error("Saving a report failed:", err);
    return fail(503, "We could not create a link right now. Your results are still on this page.");
  }
  return Response.json({ ok: true, id });
}
