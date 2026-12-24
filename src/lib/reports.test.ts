import { afterEach, describe, expect, it, vi } from "vitest";
import { loadReport, saveReport } from "./db";
import { analyzeReport, isReportId, newReportId, parseReportLines } from "./reports";

const line = {
  id: "a1", label: "Support bot", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000, inputTokens: 3000, outputTokens: 300,
  task: "chat", quality: "good_enough", repeatedPrefixShare: 0.7, batchableShare: 0, inferred: ["modelId"],
};

describe("what a public report can contain", () => {
  it("drops email, company and anything else that is not on the list", () => {
    const lines = parseReportLines([{ ...line, email: "sam@acme.test", company: "Acme", notes: "secret" }]);
    expect(lines).not.toBeNull();
    const saved = JSON.stringify(lines);
    for (const leak of ["sam@acme.test", "Acme", "secret", "inferred"]) expect(saved).not.toContain(leak);
  });

  it("refuses empty, incomplete, oversized or malformed reports", () => {
    expect(parseReportLines([])).toBeNull();
    expect(parseReportLines([{ ...line, modelId: "" }])).toBeNull();
    expect(parseReportLines([{ ...line, modelId: "openai/retired-model" }])).toBeNull();
    expect(parseReportLines(Array(7).fill(line))).toBeNull();
    expect(parseReportLines("lines")).toBeNull();
  });

  it("recalculates savings and ignores totals sent by the browser", () => {
    const honest = analyzeReport(parseReportLines([line])!);
    const forged = analyzeReport(parseReportLines([{ ...line, selfServeSavings: 9_999_999 }])!);
    expect(forged.selfServeSavingsMonthly).toBe(honest.selfServeSavingsMonthly);
  });
});

describe("report ids", () => {
  it("are 12 URL-safe characters and do not repeat", () => {
    const ids = Array.from({ length: 1000 }, newReportId);
    expect(ids.every(isReportId)).toBe(true);
    expect(new Set(ids).size).toBe(1000);
    expect(isReportId("../../etc/x")).toBe(false);
  });
});

describe("database calls (network faked)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("saves and loads a report, returning null when there is none", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.test/");
    vi.stubEnv("SUPABASE_SECRET_KEY", "secret-key");
    const lines = parseReportLines([line])!;
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    await saveReport("abcdefghijkl", lines);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://db.test/rest/v1/reports");
    expect(JSON.parse(init.body)).toEqual({ id: "abcdefghijkl", lines });

    fetchMock.mockResolvedValueOnce(Response.json([{ lines }]));
    expect(await loadReport("abcdefghijkl")).toEqual(lines);
    fetchMock.mockResolvedValueOnce(Response.json([]));
    expect(await loadReport("abcdefghijkl")).toBeNull();
  });

  it("fails loudly when the database is not set up", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    await expect(saveReport("abcdefghijkl", [])).rejects.toThrow("not set");
  });
});
