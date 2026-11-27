import { z } from "zod";
import { ORPCError } from "@orpc/server";
import { escapeHtml, type EmailMessage, type EmailStatus } from "./email";
import {
  LEAD_DEDUP_MS,
  LEAD_NOTIFICATION_TO,
  LEAD_RATE_LIMIT,
  clientIp,
  createRateLimiter,
  type StoredLead,
} from "./education-leads";

import { MORTGAGE_NOTICE_VERSION } from "./mortgage-lead-notice";

export { MORTGAGE_NOTICE_VERSION };

const money = z.number().min(0).max(1e9);
const rate = z.number().min(0).max(0.3);
const signed = z.number().min(-1e8).max(1e8);

/** Key numbers only, one shape per calculator. No free text is accepted. */
export const mortgageSummarySchema = z.discriminatedUnion("calculator", [
  z.object({
    calculator: z.literal("payment"),
    price: money,
    down: money,
    rate,
    years: z.number().int().min(1).max(40),
    frequency: z.enum(["monthly", "semi-monthly", "bi-weekly", "acc-bi-weekly", "weekly", "acc-weekly"]),
    payment: money,
    totalMortgage: money,
    premium: money,
    firstTime: z.boolean(),
  }),
  z.object({
    calculator: z.literal("affordability"),
    income: money,
    monthlyDebts: money,
    down: money,
    rate,
    maxPrice: money,
    maxMortgage: money,
    payment: money,
    zone: z.enum(["comfortable", "stretch", "maximum"]),
  }),
  z.object({
    calculator: z.literal("renewal"),
    balance: money,
    currentRate: rate,
    currentPayment: money,
    bestRate: rate,
    newPayment: money,
    monthlyShock: signed,
    offers: z.number().int().min(1).max(3),
  }),
  z.object({
    calculator: z.literal("penalty"),
    balance: money,
    contractRate: rate,
    monthsRemaining: z.number().int().min(0).max(120),
    type: z.enum(["fixed", "variable"]),
    lender: z.enum(["bank", "monoline"]),
    penalty: money,
    method: z.enum(["ird", "three-months"]),
    breakEvenMonth: z.number().int().min(0).max(120).nullable(),
  }),
  z.object({
    calculator: z.literal("closing-costs"),
    price: money,
    down: money,
    location: z.enum(["on", "toronto", "other"]),
    firstTime: z.boolean(),
    landTransferTax: money,
    total: money,
  }),
  z.object({
    calculator: z.literal("sale-proceeds"),
    price: money,
    balance: money,
    commission: z.number().min(0).max(0.2),
    net: signed,
  }),
]);
export type MortgageSummary = z.infer<typeof mortgageSummarySchema>;
export type MortgageCalculator = MortgageSummary["calculator"];

export const mortgageLeadInputSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email")),
  noticeVersion: z.literal(MORTGAGE_NOTICE_VERSION),
  summary: mortgageSummarySchema,
  /** Honeypot: real visitors never see or fill this. */
  website: z.string().max(200).optional(),
});
export type MortgageLeadInput = z.infer<typeof mortgageLeadInputSchema>;

export const CALCULATOR_NAMES: Record<MortgageCalculator, string> = {
  payment: "Mortgage Payment Calculator",
  affordability: "Affordability Calculator",
  renewal: "Renewal Calculator",
  penalty: "Penalty Calculator",
  "closing-costs": "Closing Cost Calculator",
  "sale-proceeds": "Home Sale Proceeds Calculator",
};
export const mortgageLeadSource = (calculator: MortgageCalculator) => `mortgage-${calculator}-pdf`;

export interface MortgageLeadStore {
  insert(lead: StoredLead): Promise<void>;
  /** A lead from the same email and source since the given time. */
  findRecent(email: string, source: string, since: Date): Promise<{ id: string } | undefined>;
  updateStatus(id: string, status: EmailStatus): Promise<void>;
}

const cad = (n: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

function summaryLines(s: MortgageSummary): [string, string][] {
  switch (s.calculator) {
    case "payment":
      return [
        ["Price", cad(s.price)],
        ["Down payment", cad(s.down)],
        ["Rate", pct(s.rate)],
        ["Amortization", `${s.years} years`],
        ["Frequency", s.frequency],
        ["Payment", cad(s.payment)],
        ["Total mortgage", cad(s.totalMortgage)],
        ["CMHC premium", cad(s.premium)],
        ["First-time buyer", s.firstTime ? "Yes" : "No"],
      ];
    case "affordability":
      return [
        ["Household income", cad(s.income)],
        ["Monthly debts", cad(s.monthlyDebts)],
        ["Down payment", cad(s.down)],
        ["Rate", pct(s.rate)],
        ["Max price", cad(s.maxPrice)],
        ["Max mortgage", cad(s.maxMortgage)],
        ["Monthly payment", cad(s.payment)],
        ["Comfort level", s.zone],
      ];
    case "renewal":
      return [
        ["Balance", cad(s.balance)],
        ["Current rate", pct(s.currentRate)],
        ["Current payment", cad(s.currentPayment)],
        ["Best offer rate", pct(s.bestRate)],
        ["New payment", cad(s.newPayment)],
        ["Monthly change", cad(s.monthlyShock)],
        ["Offers compared", String(s.offers)],
      ];
    case "penalty":
      return [
        ["Balance", cad(s.balance)],
        ["Contract rate", pct(s.contractRate)],
        ["Months remaining", String(s.monthsRemaining)],
        ["Type", s.type],
        ["Lender", s.lender === "bank" ? "Big bank" : "Monoline"],
        ["Penalty", cad(s.penalty)],
        ["Method", s.method === "ird" ? "Interest rate differential" : "3 months' interest"],
        ["Break-even", s.breakEvenMonth === null ? "Not within the term" : `${s.breakEvenMonth} months`],
      ];
    case "closing-costs":
      return [
        ["Price", cad(s.price)],
        ["Down payment", cad(s.down)],
        ["Location", { on: "Ontario (outside Toronto)", toronto: "City of Toronto", other: "Other province" }[s.location]],
        ["First-time buyer", s.firstTime ? "Yes" : "No"],
        ["Land transfer tax (net)", cad(s.landTransferTax)],
        ["Cash needed on closing", cad(s.total)],
      ];
    case "sale-proceeds":
      return [
        ["Sale price", cad(s.price)],
        ["Mortgage balance", cad(s.balance)],
        ["Commission", pct(s.commission)],
        ["Net proceeds", cad(s.net)],
      ];
  }
}

export function mortgageLeadNotification(
  lead: { name: string; email: string; createdAt: Date },
  summary: MortgageSummary,
): EmailMessage {
  const calculator = CALCULATOR_NAMES[summary.calculator];
  const lines: [string, string][] = [
    ["Name", lead.name],
    ["Email", lead.email],
    ["Requested", lead.createdAt.toISOString()],
    ["Calculator", calculator],
    ...summaryLines(summary),
  ];
  const intro = `A visitor downloaded the ${calculator} PDF.`;
  const outro = "No marketing consent was given by downloading the PDF.";
  return {
    to: LEAD_NOTIFICATION_TO,
    subject: `${calculator} PDF request: ${lead.name}`,
    replyTo: lead.email,
    text: `${intro}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${outro}`,
    html: `<p>${escapeHtml(intro)}</p><table>${lines
      .map(([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
      .join("")}</table><p>${outro}</p>`,
  };
}

/** Same flow as the education leads: honeypot, rate limit, de-duplication, save first, then notify. */
export function createMortgageLeadService(deps: {
  store: MortgageLeadStore;
  notify: (message: EmailMessage) => Promise<EmailStatus>;
  allow?: (key: string) => boolean;
  now?: () => Date;
  newId?: () => string;
}) {
  const allow = deps.allow ?? createRateLimiter(LEAD_RATE_LIMIT);
  const now = deps.now ?? (() => new Date());
  const newId = deps.newId ?? (() => crypto.randomUUID());
  return async function createLead(raw: unknown, headers: Headers): Promise<{ saved: true }> {
    const parsed = mortgageLeadInputSchema.safeParse(raw);
    if (!parsed.success)
      throw new ORPCError("BAD_REQUEST", { message: parsed.error.issues[0]?.message ?? "Check your details" });
    const input = parsed.data;
    if (input.website) return { saved: true };
    if (!allow(clientIp(headers)))
      throw new ORPCError("TOO_MANY_REQUESTS", { message: "Too many requests. Please wait a few minutes." });
    const createdAt = now();
    const source = mortgageLeadSource(input.summary.calculator);
    let existing: { id: string } | undefined;
    try {
      existing = await deps.store.findRecent(input.email, source, new Date(createdAt.getTime() - LEAD_DEDUP_MS));
    } catch {
      existing = undefined;
    }
    if (existing) return { saved: true };
    const lead: StoredLead = {
      id: newId(),
      name: input.name,
      email: input.email,
      source,
      noticeVersion: input.noticeVersion,
      planSummary: JSON.stringify(input.summary),
      notificationStatus: "pending",
      createdAt,
    };
    try {
      await deps.store.insert(lead);
    } catch {
      throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "We couldn’t save your request. Please try again." });
    }
    let status: EmailStatus;
    try {
      status = await deps.notify(mortgageLeadNotification(lead, input.summary));
    } catch {
      status = "failed";
    }
    try {
      await deps.store.updateStatus(lead.id, status);
    } catch {
      // The lead is saved; a status write failure must not block the visitor.
    }
    return { saved: true };
  };
}
