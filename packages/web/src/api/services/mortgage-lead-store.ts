import { and, eq, gte } from "drizzle-orm";
import { db } from "../database";
import { educationLeads } from "../database/schema";
import { dbLeadStore } from "./education-lead-store";
import type { MortgageLeadStore } from "./mortgage-leads";

/** Mortgage PDF requests share the leads table; the source column names the calculator. */
export const dbMortgageLeadStore: MortgageLeadStore = {
  insert: (lead) => dbLeadStore.insert(lead),
  updateStatus: (id, status) => dbLeadStore.updateStatus(id, status),
  async findRecent(email, source, since) {
    const [row] = await db
      .select({ id: educationLeads.id })
      .from(educationLeads)
      .where(and(eq(educationLeads.email, email), eq(educationLeads.source, source), gte(educationLeads.createdAt, since)))
      .limit(1);
    return row;
  },
};
