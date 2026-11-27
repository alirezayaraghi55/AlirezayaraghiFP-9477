import { base } from "../__core/app";
import { sendEmail } from "../services/email";
import { dbLeadStore } from "../services/education-lead-store";
import { createLeadService, leadInputSchema } from "../services/education-leads";

const createLead = createLeadService({ store: dbLeadStore, notify: (message) => sendEmail(message) });

/** Create-only: there is intentionally no endpoint that lists or reads leads. */
export const educationLeads = {
  create: base.input(leadInputSchema).handler(({ input, context }) => createLead(input, context.headers)),
};
