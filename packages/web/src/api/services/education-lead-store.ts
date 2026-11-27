import { and, eq, gte } from "drizzle-orm";
import { db } from "../database";
import { educationLeads } from "../database/schema";
import type { LeadStore } from "./education-leads";

export const dbLeadStore: LeadStore = {
  async insert(lead) {
    await db.insert(educationLeads).values(lead);
  },
  async findRecent(email, since) {
    const [row] = await db
      .select({ id: educationLeads.id })
      .from(educationLeads)
      .where(and(eq(educationLeads.email, email), gte(educationLeads.createdAt, since)))
      .limit(1);
    return row;
  },
  async updateStatus(id, status) {
    await db.update(educationLeads).set({ notificationStatus: status }).where(eq(educationLeads.id, id));
  },
};
