import { notFound } from "next/navigation";
import { rankActions } from "@/lib/advice";
import { OG_SIZE, previewImage } from "@/lib/og";
import { usd } from "@/components/format";
import { getReport } from "./report";

export const alt = "LLM cost report showing the yearly saving";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const report = await getReport((await params).id);
  if (!report) notFound();
  const { result, efficient, yearly } = report;
  const bill = `${usd(result.currentMonthly)} a month today, ${usd(result.optimisedSelfServeMonthly)} after the changes`;
  if (efficient) {
    return previewImage({ small: "We checked this LLM setup", big: "Already efficient", after: "Nothing worth changing", facts: ["Is yours? Free check, no sign-up"] });
  }
  return previewImage({
    small: "This LLM setup could save",
    big: yearly,
    after: "a year",
    facts: [bill, `Biggest win: ${rankActions(result.lines)[0].title}`],
  });
}
