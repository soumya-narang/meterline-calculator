import { describe, expect, it } from "vitest";
import type { ExtractedLine } from "./schema";
import { unstatedFields } from "./stated";

const line = (over: Partial<ExtractedLine>): ExtractedLine => ({
  label: "Job",
  model_id: "anthropic/sonnet-5.6",
  volume: { count: 40000, per: "month" },
  input_tokens: 400,
  output_tokens: 20,
  task: "classification",
  quality: "good_enough",
  repeated_prefix_share: 0.3,
  batchable_share: 1,
  inferred_fields: [],
  ...over,
});

describe("checking the model's claims against the user's text", () => {
  it("accepts values the user really wrote", () => {
    const text = "Claude Sonnet 5.6, 40k requests a month, 1,200 tokens in, 80 out, 70% repeated, 25 percent can wait";
    expect(unstatedFields(line({ input_tokens: 1200, output_tokens: 80, repeated_prefix_share: 0.7, batchable_share: 0.25 }), text)).toEqual([]);
  });

  it("flags a stand-in for a model we do not list (live run: GPT-3.5 became GPT-6 Luna)", () => {
    const text = "We use GPT-3.5 for classification, 2M requests a day, answers are one word.";
    const fields = unstatedFields(line({ model_id: "openai/gpt-6-luna", volume: { count: 2_000_000, per: "day" } }), text);
    expect(fields).toContain("modelId");
    expect(fields).not.toContain("requestsPerMonth");
  });

  it("flags a model named without its version, or with another version", () => {
    expect(unstatedFields(line({}), "on Sonnet")).toContain("modelId");
    expect(unstatedFields(line({ model_id: "mistral/large-3" }), "on Mistral Large 3.5")).toContain("modelId");
    expect(unstatedFields(line({ model_id: "openai/gpt-6-luna" }), "on gpt-6-luna.")).not.toContain("modelId");
  });

  it("flags what was worked out from a hint (live run: overnight became 100% can wait)", () => {
    const fields = unstatedFields(line({ volume: { count: 200_000, per: "day" } }), "a nightly job that tags 200k tickets");
    expect(fields).toEqual(expect.arrayContaining(["requestsPerMonth", "batchableShare"]));
  });
});
