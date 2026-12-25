import { usd } from "@/components/format";
import { clientIp } from "@/lib/client-ip";
import { saveLead, saveReport, takeHit } from "@/lib/db";
import { reportEmail, sendEmail } from "@/lib/email";
import { leadSchema } from "@/lib/leads";
import { analyzeReport, newReportId, parseReportLines } from "@/lib/reports";
import { SITE_URL } from "@/lib/site";

const MAX_BODY_CHARS = 12_000;
const HOUR = 60 * 60;
const DAY = 24 * HOUR;

/** Per visitor. A person saves a report once or twice, so five an hour is generous. */
const MAX_PER_IP = 5;
/** Per address, so nobody can use our form to flood someone else's inbox. */
const MAX_PER_EMAIL = 3;
/** Resend's free plan stops at 100 a day. We stop first, and show the link on the page instead. */
const MAX_EMAILS_PER_DAY = 90;

function fail(status: number, message: string) {
  return Response.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) return fail(413, "This report is too large to save.");
  let body: Record<string, unknown>;
  try {
    body = Object(JSON.parse(text));
  } catch {
    return fail(400, "That did not look right. Please try again.");
  }
  // A hidden field that people never see. Simple bots fill in every box.
  if (body.website) return fail(400, "That did not look right. Please try again.");

  const lead = leadSchema.safeParse(body);
  if (!lead.success) {
    const badEmail = lead.error.issues.some((i) => i.path[0] === "email");
    return fail(400, badEmail ? "Please check the email address." : "Please check the form and try again.");
  }
  const lines = parseReportLines(body.lines);
  if (!lines) return fail(400, "Some workloads are incomplete. Please check the form and calculate again.");

  try {
    const { email } = lead.data;
    if ((await takeHit("lead-ip", clientIp(request), MAX_PER_IP, HOUR)) > 0 || (await takeHit("lead-email", email, MAX_PER_EMAIL, DAY)) > 0) {
      return fail(429, "You have saved a few reports already. Please try again later. Your results are still on this page.");
    }

    // The workload goes in the public report. The person's details go in a separate, private table.
    const id = newReportId();
    const result = analyzeReport(lines);
    await saveReport(id, lines);
    await saveLead(lead.data, { id, monthlySaving: result.totalSavingsMonthly, monthlyBillAfter: result.optimisedSelfServeMonthly });

    // The lead is safe by now. If the email fails, the page shows the link and says so.
    let emailed = false;
    try {
      if ((await takeHit("emails", "all", MAX_EMAILS_PER_DAY, DAY)) === 0) {
        await sendEmail(email, reportEmail(lead.data.kind, `${SITE_URL}/r/${id}`, usd(result.selfServeSavingsMonthly * 12), lead.data.wantsCall));
        emailed = true;
      }
    } catch (err) {
      console.error("Sending the report email failed:", err);
    }
    return Response.json({ ok: true, id, emailed });
  } catch (err) {
    console.error("Saving a lead failed:", err);
    return fail(503, "We could not save this right now. Your results are still on this page.");
  }
}
