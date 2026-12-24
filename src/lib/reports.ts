import { randomBytes } from "node:crypto";
import { z } from "zod";
import { analyzeWorkload, type WorkloadResult } from "./engine";
import { formLineSchema, lineProblems, MAX_LINES, toWorkloadLine } from "./schema";

/**
 * What a shared report holds. This list is the privacy rule: zod drops every field that is not
 * named here, so an email or company name sent by mistake can never be saved or shown.
 */
export const reportLineSchema = formLineSchema.pick({
  id: true,
  label: true,
  modelId: true,
  requestsPerMonth: true,
  inputTokens: true,
  outputTokens: true,
  task: true,
  quality: true,
  repeatedPrefixShare: true,
  batchableShare: true,
});
export type ReportLine = z.infer<typeof reportLineSchema>;

const reportLinesSchema = z.array(reportLineSchema).min(1).max(MAX_LINES);

/** Returns clean lines that the engine can price, or null. Used when saving and again when loading. */
export function parseReportLines(input: unknown): ReportLine[] | null {
  const parsed = reportLinesSchema.safeParse(input);
  if (!parsed.success) return null;
  return parsed.data.some((line) => lineProblems(line).length > 0) ? null : parsed.data;
}

/** 9 random bytes = 72 bits, written as 12 URL-safe characters. Too many to guess. */
export function newReportId(): string {
  return randomBytes(9).toString("base64url");
}

export function isReportId(id: string): boolean {
  return /^[A-Za-z0-9_-]{12}$/.test(id);
}

/** Savings are always recalculated from the workload. We never trust a total sent by a browser. */
export function analyzeReport(lines: ReportLine[]): WorkloadResult {
  return analyzeWorkload(lines.map(toWorkloadLine));
}
