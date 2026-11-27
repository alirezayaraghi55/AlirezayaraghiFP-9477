import { z } from "zod";
import { ORPCError } from "@orpc/server";
import { escapeHtml, type EmailMessage, type EmailStatus } from "./email";
import { LEAD_NOTICE_VERSION } from "./education-lead-notice";

export { LEAD_NOTICE_VERSION };

export const LEAD_NOTIFICATION_TO = "alireza.yaraghi@gmail.com";
export const LEAD_SOURCE = "education-planner-pdf";
export const LEAD_RATE_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
export const LEAD_DEDUP_MS = 2 * 60 * 1000;

/** Compact plan summary. Deliberately has no field for children's names. */
export const planSummarySchema = z.object({
  children: z.number().int().min(1).max(6),
  ages: z.array(z.number().int().min(0).max(17)).min(1).max(6),
  totalMonthly: z.number().min(0).max(100000),
  coveragePercent: z.number().min(0).max(1000),
  totalNeeded: z.number().min(0).max(1e8),
  totalNeededToday: z.number().min(0).max(1e8),
  province: z.enum(["ON", "BC", "QC", "other"]),
  resp: z.boolean(),
  catchUp: z.boolean(),
  schoolCostToday: z.number().min(0).max(1e6),
  dollarView: z.enum(["future", "today"]),
});

export const leadInputSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email")),
  noticeVersion: z.literal(LEAD_NOTICE_VERSION),
  plan: planSummarySchema,
  /** Honeypot: real visitors never see or fill this. */
  website: z.string().max(200).optional(),
});

export type LeadInput = z.infer<typeof leadInputSchema>;
export type PlanSummary = z.infer<typeof planSummarySchema>;
export type StoredLead = {
  id: string;
  name: string;
  email: string;
  source: string;
  noticeVersion: string;
  planSummary: string;
  notificationStatus: string;
  createdAt: Date;
};

export interface LeadStore {
  insert(lead: StoredLead): Promise<void>;
  findRecent(email: string, since: Date): Promise<{ id: string } | undefined>;
  updateStatus(id: string, status: EmailStatus): Promise<void>;
}

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    return true;
  };
}

export function clientIp(headers: Headers) {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);

export function leadNotification(lead: { name: string; email: string; createdAt: Date }, plan: PlanSummary): EmailMessage {
  const lines: [string, string][] = [
    ["Name", lead.name],
    ["Email", lead.email],
    ["Requested", lead.createdAt.toISOString()],
    ["Children", `${plan.children} (ages ${plan.ages.join(", ")})`],
    ["Coverage", `${Math.round(plan.coveragePercent)}%`],
    ["Total monthly saving", fmt(plan.totalMonthly)],
    ["School costs (future dollars)", fmt(plan.totalNeeded)],
    ["School costs (today's dollars)", fmt(plan.totalNeededToday)],
    ["Annual school cost today", fmt(plan.schoolCostToday)],
    ["Province", plan.province],
    ["RESP grants", plan.resp ? "Included" : "Excluded"],
    ["Catch-up grants", plan.catchUp ? "On" : "Off"],
  ];
  return {
    to: LEAD_NOTIFICATION_TO,
    subject: `Education plan PDF request: ${lead.name}`,
    replyTo: lead.email,
    text: `A visitor downloaded the Education Fund Planner PDF.\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nNo marketing consent was given by downloading the PDF.`,
    html: `<p>A visitor downloaded the Education Fund Planner PDF.</p><table>${lines
      .map(([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
      .join("")}</table><p>No marketing consent was given by downloading the PDF.</p>`,
  };
}

export function createLeadService(deps: {
  store: LeadStore;
  notify: (message: EmailMessage) => Promise<EmailStatus>;
  allow?: (key: string) => boolean;
  now?: () => Date;
  newId?: () => string;
}) {
  const allow = deps.allow ?? createRateLimiter(LEAD_RATE_LIMIT);
  const now = deps.now ?? (() => new Date());
  const newId = deps.newId ?? (() => crypto.randomUUID());
  return async function createLead(raw: unknown, headers: Headers): Promise<{ saved: true }> {
    const parsed = leadInputSchema.safeParse(raw);
    if (!parsed.success)
      throw new ORPCError("BAD_REQUEST", { message: parsed.error.issues[0]?.message ?? "Check your details" });
    const input = parsed.data;
    if (input.website) return { saved: true };
    if (!allow(clientIp(headers)))
      throw new ORPCError("TOO_MANY_REQUESTS", { message: "Too many requests. Please wait a few minutes." });
    const createdAt = now();
    let existing: { id: string } | undefined;
    try {
      existing = await deps.store.findRecent(input.email, new Date(createdAt.getTime() - LEAD_DEDUP_MS));
    } catch {
      existing = undefined;
    }
    if (existing) return { saved: true };
    const lead: StoredLead = {
      id: newId(),
      name: input.name,
      email: input.email,
      source: LEAD_SOURCE,
      noticeVersion: input.noticeVersion,
      planSummary: JSON.stringify(input.plan),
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
      status = await deps.notify(leadNotification(lead, input.plan));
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
