# Unit economics

Every input here is our assumption unless it says otherwise. Replace them with Meterline's real numbers and the method still works.

## What a customer is worth
Meterline sells at 20% off list price. We assume it buys committed capacity at 30% off.

| For a customer using $10,000 a month at list price | |
|---|---|
| Customer pays Meterline (20% off) | $8,000 a month, $96,000 a year |
| Meterline pays providers (30% off) | $7,000 a month |
| Gross profit | $1,000 a month, $12,000 a year (12.5% margin) |
| Customer stays 2 years | **$24,000 lifetime gross profit** |

The margin is thin, so size decides everything. A customer like C. from our calls, at about $3,000 a month, brings in only $3,600 a year in gross profit. That cannot pay for a sales team.

**The tool also shrinks Meterline's own sale.** For the brief's example workload, our advice cuts a $25,280 bill to about $480. Meterline can then only discount the $480. So the best lead is not the report with the biggest saving. It is the one where the bill is **still above $5,000 a month after our changes**. We call that a qualified report.

## Funnel
| Step | Rate | Per 11,000 reports |
|---|---|---|
| Finished report → qualified | 5% | 550 |
| Qualified → call booked | 10% | 55 |
| Call → paying customer | 20% | 11 |

That is one customer for every 1,000 reports.

## Cost to win a customer, by channel
Our time is costed at $50 an hour. Each sales call costs $300, and it takes five calls to win one customer, so sales adds $1,500.

| Channel | Hours | Cost | Reports | Customers | Marketing cost each | With sales |
|---|---|---|---|---|---|---|
| Show HN | 20 | $1,000 | 400 | 0.4 | $2,500 | $4,000 |
| Communities and replies | 40 | $2,000 | 300 | 0.3 | $6,667 | $8,167 |
| Shared reports | 10 | $500 | 200 | 0.2 | $2,500 | $4,000 |
| Measured reports via the gateway | 30 | $1,500 | 60 | 0.6 | $2,500 | $4,000 |

Measured reports bring far fewer people, but we assume half are qualified, because Meterline chooses who to offer them to.

Running the tool costs almost nothing. One intake call is about 2,300 tokens in and 600 out, or roughly $0.002 at Gemini 3.5 Flash-Lite's paid price. It is free on the current tier.

## What makes it profitable
At $4,000 to win a customer and $1,000 a month in gross profit, Meterline earns the money back in **4 months**. Lifetime profit is 6 times the cost.

It breaks even when winning a customer costs $24,000. After $1,500 of sales cost, that leaves $22,500 for marketing. Communities, the most expensive channel, cost $6.67 a report, so it needs one customer per 3,370 reports or better. We assumed one per 1,000, so conversion can fall to about a third of our guess before the worst channel loses money.

## $1M ARR in 18 months
$1,000,000 ÷ $96,000 = **11 customers**. From the funnel, that takes 11,000 finished reports. Allowing 3 months to close a deal leaves 15 months to collect them: **about 730 reports a month**.

All of these would have to be true:
1. Average customers use $10,000 a month at list price. At $3,000 it takes 35 customers and about 35,000 reports.
2. At least 5% of reports stay above $5,000 a month after optimising.
3. Shared reports keep bringing visitors, because a launch spike alone will not give 730 a month.
4. Meterline really does buy at 30% off or better.

ARR also flatters a reseller. $1M in ARR is only about $125,000 in gross profit. Reaching $1M in gross profit would take about 83 customers this size.

The weakest assumption is number 2. It is the first thing we would measure.
