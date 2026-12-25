import { createHmac } from "node:crypto";
import type { Lead } from "./leads";
import { parseReportLines, type ReportLine } from "./reports";

/**
 * The only file that talks to the database, and the only one that reads its secret key.
 * It uses Supabase's REST API directly: a handful of calls do not need a client library.
 */

export function databaseReady(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

function connection(): { url: string; key: string } {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_SECRET_KEY is not set");
  return { url: `${new URL(url).origin}/rest/v1`, key };
}

/** POST to a table (adds a row) or to `rpc/<name>` (runs one of our SQL functions). */
async function post(path: string, body: object): Promise<Response> {
  const { url, key } = connection();
  const response = await fetch(`${url}/${path}`, {
    method: "POST",
    headers: { apikey: key, "content-type": "application/json", ...(path.startsWith("rpc/") ? {} : { prefer: "return=minimal" }) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Database returned HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response;
}

export async function saveReport(id: string, lines: ReportLine[]): Promise<void> {
  await post("reports", { id, lines });
}

/** Returns null when there is no such report, or when a model in it is no longer in our catalog. */
export async function loadReport(id: string): Promise<ReportLine[] | null> {
  const { url, key } = connection();
  const response = await fetch(`${url}/reports?id=eq.${encodeURIComponent(id)}&select=lines`, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(8_000),
    // Reports never change, so a popular link does not hit the database on every visit.
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Database returned HTTP ${response.status}`);
  const rows = (await response.json()) as Array<{ lines: unknown }>;
  return rows.length > 0 ? parseReportLines(rows[0].lines) : null;
}

export async function saveLead(lead: Lead, report: { id: string; monthlySaving: number; monthlyBillAfter: number }): Promise<void> {
  await post("leads", {
    kind: lead.kind,
    email: lead.email,
    company: lead.company,
    role: lead.role,
    spend_band: lead.spendBand,
    wants_call: lead.wantsCall,
    report_id: report.id,
    monthly_saving: report.monthlySaving,
    monthly_bill_after: report.monthlyBillAfter,
  });
}

/**
 * Count one use of `limit` by `who` (an IP or an email). Returns 0 if allowed, or the seconds to wait.
 * `who` is scrambled with our secret key first, so the table never holds a readable IP or email.
 */
export async function takeHit(limit: string, who: string, max: number, windowSec: number): Promise<number> {
  const key = createHmac("sha256", connection().key).update(`${limit}:${who}`).digest("hex").slice(0, 32);
  return (await (await post("rpc/take_hit", { p_key: `${limit}:${key}`, p_max: max, p_window_sec: windowSec })).json()) as number;
}

/** Set aside money for one LLM call. Returns the UTC day it was counted on, or null at the cap. */
export async function reserveSpend(usd: number, capUsd: number): Promise<string | null> {
  return (await (await post("rpc/reserve_spend", { p_usd: usd, p_cap: capUsd })).json()) as string | null;
}

export async function settleSpend(day: string, reservedUsd: number, actualUsd: number): Promise<void> {
  await post("rpc/settle_spend", { p_day: day, p_reserved: reservedUsd, p_actual: actualUsd });
}
