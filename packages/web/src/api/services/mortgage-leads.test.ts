import { describe, expect, it, vi } from "vitest";
import type { StoredLead } from "./education-leads";
import {
  MORTGAGE_NOTICE_VERSION,
  createMortgageLeadService,
  mortgageLeadInputSchema,
  mortgageLeadNotification,
  mortgageLeadSource,
  type MortgageLeadStore,
} from "./mortgage-leads";

const summary = {
  calculator: "payment" as const,
  price: 800000,
  down: 160000,
  rate: 0.05,
  years: 25,
  frequency: "monthly" as const,
  payment: 3722.1,
  totalMortgage: 640000,
  premium: 0,
  firstTime: false,
};
const valid = { name: "Sam Lee", email: " Sam@Example.com ", noticeVersion: MORTGAGE_NOTICE_VERSION, summary };
const headers = () => new Headers({ "x-forwarded-for": "5.6.7.8" });

function memoryStore() {
  const rows: StoredLead[] = [];
  const store: MortgageLeadStore = {
    async insert(lead) {
      rows.push({ ...lead });
    },
    async findRecent(email, source, since) {
      return rows.find((r) => r.email === email && r.source === source && r.createdAt >= since);
    },
    async updateStatus(id, status) {
      const row = rows.find((r) => r.id === id);
      if (row) row.notificationStatus = status;
    },
  };
  return { rows, store };
}

describe("mortgage lead validation", () => {
  it("accepts each calculator's summary and strips unknown fields", () => {
    const parsed = mortgageLeadInputSchema.parse({ ...valid, summary: { ...summary, address: "1 Main St" } });
    expect(parsed.email).toBe("sam@example.com");
    expect(JSON.stringify(parsed.summary)).not.toContain("Main St");
  });
  it("rejects an unknown calculator, a bad notice version and out-of-range numbers", () => {
    expect(mortgageLeadInputSchema.safeParse({ ...valid, summary: { ...summary, calculator: "x" } }).success).toBe(false);
    expect(mortgageLeadInputSchema.safeParse({ ...valid, noticeVersion: "lead-pdf" }).success).toBe(false);
    expect(mortgageLeadInputSchema.safeParse({ ...valid, summary: { ...summary, rate: 5 } }).success).toBe(false);
  });
});

describe("mortgage lead service", () => {
  it("saves with a per-calculator source and de-duplicates per calculator", async () => {
    const { rows, store } = memoryStore();
    let n = 0;
    const notify = vi.fn(async () => "not_configured" as const);
    const create = createMortgageLeadService({ store, notify, newId: () => `id-${++n}`, allow: () => true });
    await create(valid, headers());
    await create(valid, headers());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ source: "mortgage-payment-pdf", notificationStatus: "not_configured" });
    const sale = { calculator: "sale-proceeds" as const, price: 900000, balance: 400000, commission: 0.05, net: 420000 };
    await create({ ...valid, summary: sale }, headers());
    expect(rows.map((r) => r.source)).toEqual([mortgageLeadSource("payment"), "mortgage-sale-proceeds-pdf"]);
    expect(notify).toHaveBeenCalledTimes(2);
  });
  it("silently accepts honeypot submissions without saving", async () => {
    const { rows, store } = memoryStore();
    const create = createMortgageLeadService({ store, notify: async () => "sent" });
    await expect(create({ ...valid, website: "spam" }, headers())).resolves.toEqual({ saved: true });
    expect(rows).toHaveLength(0);
  });
  it("rate limits by IP", async () => {
    const { store } = memoryStore();
    const create = createMortgageLeadService({ store, notify: async () => "sent", allow: () => false });
    await expect(create(valid, headers())).rejects.toThrow(/Too many/);
  });
  it("escapes visitor text in the notification", () => {
    const msg = mortgageLeadNotification(
      { name: "<b>Sam</b>", email: "sam@example.com", createdAt: new Date(0) },
      summary,
    );
    expect(msg.html).not.toContain("<b>Sam</b>");
    expect(msg.text).toContain("Mortgage Payment Calculator");
  });
});
