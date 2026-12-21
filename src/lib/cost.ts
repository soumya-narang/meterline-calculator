export interface Usage {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
}

/** Prices are in US dollars per 1 million tokens. */
export interface Price {
  inputPerMTok: number;
  outputPerMTok: number;
}

export function monthlyCost(usage: Usage, price: Price): number {
  const inputCost = usage.inputTokens * price.inputPerMTok;
  const outputCost = usage.outputTokens * price.outputPerMTok;
  return (usage.requestsPerMonth * (inputCost + outputCost)) / 1_000_000;
}