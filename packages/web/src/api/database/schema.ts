import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

/**
 * Define your database schema here, then apply it with `bun run db:push`
 * (from packages/web). Table patterns and conventions: skills/app/references/api.md
 */

/** Education planner PDF requests. Plan summary never includes children's names. */
export const educationLeads = sqliteTable(
  "education_leads",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    source: text("source").notNull(),
    noticeVersion: text("notice_version").notNull(),
    planSummary: text("plan_summary").notNull(),
    notificationStatus: text("notification_status").notNull().default("pending"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("education_leads_email_created_idx").on(table.email, table.createdAt)],
);
