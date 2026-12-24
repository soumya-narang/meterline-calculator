import { parseReportLines, type ReportLine } from "./reports";

/**
 * The only file that talks to the database, and the only one that reads its secret key.
 * It uses Supabase's REST API directly: two calls do not need a client library.
 */

function connection(): { url: string; headers: Record<string, string> } {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_SECRET_KEY is not set");
  return { url: `${new URL(url).origin}/rest/v1`, headers: { apikey: key, "content-type": "application/json" } };
}

export async function saveReport(id: string, lines: ReportLine[]): Promise<void> {
  const { url, headers } = connection();
  const response = await fetch(`${url}/reports`, {
    method: "POST",
    headers: { ...headers, prefer: "return=minimal" },
    body: JSON.stringify({ id, lines }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Database returned HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
}

/** Returns null when there is no such report, or when a model in it is no longer in our catalog. */
export async function loadReport(id: string): Promise<ReportLine[] | null> {
  const { url, headers } = connection();
  const response = await fetch(`${url}/reports?id=eq.${encodeURIComponent(id)}&select=lines`, {
    headers,
    signal: AbortSignal.timeout(8_000),
    // Reports never change, so a popular link does not hit the database on every visit.
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Database returned HTTP ${response.status}`);
  const rows = (await response.json()) as Array<{ lines: unknown }>;
  return rows.length > 0 ? parseReportLines(rows[0].lines) : null;
}
