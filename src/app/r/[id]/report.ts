import { cache } from "react";
import { EFFICIENT_BELOW_USD } from "@/lib/advice";
import { loadReport } from "@/lib/db";
import { analyzeReport, isReportId } from "@/lib/reports";
import { usd } from "@/components/format";

/** Shared by the page, its title and its preview image. `cache` means one load per request. */
export const getReport = cache(async (id: string) => {
  if (!isReportId(id)) return null;
  const lines = await loadReport(id);
  if (!lines) return null;
  const result = analyzeReport(lines);
  return { lines, result, efficient: result.selfServeSavingsMonthly < EFFICIENT_BELOW_USD, yearly: usd(result.selfServeSavingsMonthly * 12) };
});
