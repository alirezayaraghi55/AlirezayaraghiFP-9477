import { describe, expect, it, vi } from "vitest";
import {
  LEAD_NOTICE_VERSION,
  LEAD_NOTIFICATION_TO,
  clientIp,
  createLeadService,
  createRateLimiter,
  leadInputSchema,
  type LeadStore,
  type StoredLead,
} from "./education-leads";
import { escapeHtml, sendEmail } from "./email";

const plan = {
  children: 1,
  ages: [7],
  totalMonthly: 300,
  coveragePercent: 64.2,
  totalNeeded: 160000,
  totalNeededToday: 112000,
  province: "ON" as const,
  resp: true,
  catchUp: false,
  schoolCostToday: 28000,
  dollarView: "future" as const,
};
const valid = { name: "Sam Lee", email: " Sam@Example.com ", noticeVersion: LEAD_NOTICE_VERSION, plan };
const headers = (ip = "1.2.3.4") => new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` });

function memoryStore(fail?: Partial<Record<keyof LeadStore, boolean>>) {
  const rows: StoredLead[] = [];
  const store: LeadStore = {
    async insert(lead) {
      if (fail?.insert) throw new Error("db down");
      rows.push({ ...lead });
    },
    async findRecent(email, since) {
      return rows.find((r) => r.email === email && r.createdAt >= since);
    },
    async updateStatus(id, status) {
      if (fail?.updateStatus) throw new Error("db down");
      const row = rows.find((r) => r.id === id);
      if (row) row.notificationStatus = status;
    },
  };
  return { rows, store };
}

describe("lead validation", () => {
  it("normalizes email and strips unknown plan fields such as child names", () => {
    const parsed = leadInputSchema.parse({ ...valid, plan: { ...plan, names: ["Ava"] } });
    expect(parsed.email).toBe("sam@example.com");
    expect(JSON.stringify(parsed.plan)).not.toContain("Ava");
  });
  it("rejects bad email, empty name and wrong notice version", () => {
    expect(leadInputSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(leadInputSchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
    expect(leadInputSchema.safeParse({ ...valid, noticeVersion: "old" }).success).toBe(false);
  });
  it("reads the first forwarded IP", () => {
    expect(clientIp(headers("9.9.9.9"))).toBe("9.9.9.9");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("lead service", () => {
  it("saves first, then records the notification status", async () => {
    const { rows, store } = memoryStore();
    const notify = vi.fn(async () => "not_configured" as const);
    const create = createLeadService({ store, notify, newId: () => "lead-1" });
    await expect(create(valid, headers())).resolves.toEqual({ saved: true });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "lead-1", email: "sam@example.com", notificationStatus: "not_configured" });
    expect(rows[0].planSummary).toContain('"coveragePercent":64.2');
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ to: LEAD_NOTIFICATION_TO, replyTo: "sam@example.com" }));
  });
  it("keeps the lead and succeeds when notification fails or throws", async () => {
    const { rows, store } = memoryStore();
    const create = createLeadService({ store, notify: async () => { throw new Error("smtp"); } });
    await expect(create(valid, headers())).resolves.toEqual({ saved: true });
    expect(rows[0].notificationStatus).toBe("failed");
    const second = memoryStore({ updateStatus: true });
    const create2 = createLeadService({ store: second.store, notify: async () => "sent" });
    await expect(create2(valid, headers())).resolves.toEqual({ saved: true });
    expect(second.rows).toHaveLength(1);
  });
  it("fails without notifying when the save fails", async () => {
    const { store } = memoryStore({ insert: true });
    const notify = vi.fn(async () => "sent" as const);
    const create = createLeadService({ store, notify });
    await expect(create(valid, headers())).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
    expect(notify).not.toHaveBeenCalled();
  });
  it("de-duplicates the same email within two minutes", async () => {
    const { rows, store } = memoryStore();
    let t = new Date("2026-01-01T12:00:00Z").getTime();
    const notify = vi.fn(async () => "sent" as const);
    const create = createLeadService({ store, notify, now: () => new Date(t) });
    await create(valid, headers());
    t += 60_000;
    await create({ ...valid, email: "sam@example.com" }, headers());
    expect(rows).toHaveLength(1);
    expect(notify).toHaveBeenCalledTimes(1);
    t += 3 * 60_000;
    await create(valid, headers());
    expect(rows).toHaveLength(2);
  });
  it("silently drops honeypot submissions", async () => {
    const { rows, store } = memoryStore();
    const notify = vi.fn(async () => "sent" as const);
    const create = createLeadService({ store, notify });
    await expect(create({ ...valid, website: "spam.example" }, headers())).resolves.toEqual({ saved: true });
    expect(rows).toHaveLength(0);
    expect(notify).not.toHaveBeenCalled();
  });
  it("rate limits five requests per IP per ten minutes", async () => {
    const { store } = memoryStore();
    const create = createLeadService({ store, notify: async () => "sent" });
    for (let i = 0; i < 5; i++) await create({ ...valid, email: `p${i}@example.com` }, headers("5.5.5.5"));
    await expect(create({ ...valid, email: "p6@example.com" }, headers("5.5.5.5"))).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
    await expect(create({ ...valid, email: "other@example.com" }, headers("6.6.6.6"))).resolves.toEqual({ saved: true });
  });
  it("rate limiter window expires", () => {
    const allow = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(allow("a", 0)).toBe(true);
    expect(allow("a", 500)).toBe(false);
    expect(allow("a", 1500)).toBe(true);
  });
});

describe("email", () => {
  it("escapes HTML", () => {
    expect(escapeHtml(`<b onclick="x">&'`)).toBe("&lt;b onclick=&quot;x&quot;&gt;&amp;&#39;");
  });
  it("reports not_configured without calling the provider", async () => {
    const fetchImpl = vi.fn();
    const message = { to: "a@b.c", subject: "s", html: "h", text: "t" };
    await expect(sendEmail(message, {}, fetchImpl as never)).resolves.toBe("not_configured");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("posts to Resend and maps failures", async () => {
    const env = { RESEND_API_KEY: "k", LEAD_NOTIFICATION_FROM: "Ali <a@x.com>" };
    const message = { to: "a@b.c", subject: "s", html: "h", text: "t", replyTo: "r@b.c" };
    const ok = vi.fn(async () => new Response("{}", { status: 200 }));
    await expect(sendEmail(message, env, ok as never)).resolves.toBe("sent");
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body as string)).toMatchObject({ to: ["a@b.c"], reply_to: "r@b.c" });
    await expect(sendEmail(message, env, (async () => new Response("", { status: 422 })) as never)).resolves.toBe("failed");
    await expect(sendEmail(message, env, (async () => { throw new Error("net"); }) as never)).resolves.toBe("failed");
  });
  it("escapes visitor input in the notification", async () => {
    const { store } = memoryStore();
    const notify = vi.fn(async () => "sent" as const);
    await createLeadService({ store, notify })({ ...valid, name: "<script>x</script>" }, headers());
    const message = notify.mock.calls[0] as unknown as [{ html: string }];
    expect(message[0].html).not.toContain("<script>");
    expect(message[0].html).toContain("&lt;script&gt;");
  });
});
