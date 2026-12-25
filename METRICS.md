# Metrics

## North Star: qualified reports per week
A qualified report is one where the bill is **still above $5,000 a month after our recommended changes**.

People use this tool a few times a year, so daily users would tell us nothing. Total savings found would be worse. It rewards wasteful setups, and our advice shrinks those bills until Meterline has little left to discount. What Meterline can sell to is the bill that remains. We already store that number with every saved report (`monthly_bill_after`).

## Three numbers that drive it
| Input | What it means | Week-1 target |
|---|---|---|
| **Finish rate** | Visitors who reach their results | 30% |
| **Share rate** | Finished reports that become a public link. This is the growth loop | 10% |
| **Contact rate** | Finished reports where someone leaves an email | 10% |

A fourth number keeps us honest: **the share of reports that say "already efficient"**. If it drops to zero, we have probably started inventing savings.

## What we would instrument first
Reports are calculated in the browser, so today we only see the ones that are saved or shared. We cannot yet measure the finish rate or the North Star in full. In order, we would record:

1. Page visited, and whether the visitor came from a shared report
2. Results shown, with the bill after changes and which levers mattered, but no workload names
3. Link created
4. Email left, and whether a call was requested
5. The AI helper's outcome: worked, failed and why, or skipped

Events 1 and 2 come first, because every other rate is divided by them. No cookies are needed, only counts.

## What would make us change direction
- **Fewer than 10 of the first 500 reports are qualified (2%).** Our plan assumes 5%. The audience is too small-scale for Meterline, so we would go after platform leads at larger companies instead of launching to developers in general.
- **Finish rate below 15% after two weeks.** The form asks too much. We would let people start from a bill total or a usage export.
- **Share rate below 3% after 300 reports.** The report is not worth forwarding, and growth cannot rely on it. We would rework the results page before promoting the tool again.
- **No calls from the first 30 qualified reports.** People like the calculator but do not want what Meterline sells. We would test the offer itself, not the tool.
