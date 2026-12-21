import { describe, expect, it } from "vitest";
import { monthlyCost } from "./cost";

// Made-up round prices: this tests the formula, not any provider's price list.
const price = { inputPerMTok: 2, outputPerMTok: 10 };

describe("monthlyCost", () => {
  it("charges input and output tokens at their own rates", () => {
    const usage = { requestsPerMonth: 10_000, inputTokens: 1_000, outputTokens: 500 };
    // input: 10M tokens x $2 = $20; output: 5M tokens x $10 = $50
    expect(monthlyCost(usage, price)).toBe(70);
  });

  it("is zero when there are no requests", () => {
    const usage = { requestsPerMonth: 0, inputTokens: 1_000, outputTokens: 500 };
    expect(monthlyCost(usage, price)).toBe(0);
  });
});