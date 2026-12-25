import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/leads/route";
import { leadSchema } from "./leads";

const line = {
  id: "a1", label: "Support bot", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000, inputTokens: 3000, outputTokens: 300,
  task: "chat", quality: "good_enough", repeatedPrefixShare: 0.7, batchableShare: 0, inferred: [],
};
const form = { kind: "report", email: " Sam@Acme.test ", company: "Acme", role: "", spendBand: "unknown", wantsCall: true, website: "", lines: [line] };

describe("lead form rules", () => {
  it("needs only an email, tidies it, and stores empty boxes as no answer", () => {
    expect(leadSchema.parse({ kind: "report", email: " Sam@Acme.test " })).toEqual({
      kind: "report", email: "sam@acme.test", company: null, role: null, spendBand: null, wantsCall: false,
    });
    expect(leadSchema.parse({ ...form, company: "  " }).company).toBeNull();
  });

  it("rejects a bad email, an unknown spend band and overlong text", () => {
    expect(leadSchema.safeParse({ ...form, email: "sam@" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...form, spendBand: "lots" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...form, company: "x".repeat(101) }).success).toBe(false);
  });
});

describe("saving a lead (database and email faked)", () => {
  /** Every request the endpoint makes, as [path, body]. */
  let calls: Array<[string, string]>;
  let hitsAnswer: number;
  let emailStatus: number;

  beforeEach(() => {
    calls = [];
    hitsAnswer = 0;
    emailStatus = 200;
    vi.stubEnv("SUPABASE_URL", "https://db.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "k");
    vi.stubEnv("RESEND_API_KEY", "r");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      const { host, pathname } = new URL(url);
      calls.push([pathname, String(init.body)]);
      if (host === "api.resend.com") return new Response("{}", { status: emailStatus });
      return pathname.endsWith("take_hit") ? Response.json(hitsAnswer) : new Response(null, { status: 201 });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const send = (body: object) => POST(new Request("https://site.test/api/leads", { method: "POST", body: JSON.stringify(body) }));
  const bodyOf = (path: string) => calls.find(([p]) => p.endsWith(path))?.[1] ?? "";

  it("keeps the email and company out of the public report, and puts them in the private table", async () => {
    expect(await (await send(form)).json()).toMatchObject({ ok: true, emailed: true });
    expect(bodyOf("/reports")).toContain("Support bot");
    expect(bodyOf("/reports").toLowerCase()).not.toContain("acme");
    expect(JSON.parse(bodyOf("/leads"))).toMatchObject({ email: "sam@acme.test", company: "Acme", role: null, wants_call: true });
  });

  it("still saves the lead and says so honestly when the email cannot be sent", async () => {
    emailStatus = 403;
    expect(await (await send(form)).json()).toMatchObject({ ok: true, emailed: false });
    expect(bodyOf("/leads")).not.toBe("");
  });

  it("saves and sends nothing for a bot, a bad email or a visitor over the limit", async () => {
    expect((await send({ ...form, website: "spam" })).status).toBe(400);
    expect((await send({ ...form, email: "nope" })).status).toBe(400);
    expect(calls).toEqual([]);
    hitsAnswer = 60;
    expect((await send(form)).status).toBe(429);
    expect(calls.every(([p]) => p.endsWith("take_hit"))).toBe(true);
  });
});
