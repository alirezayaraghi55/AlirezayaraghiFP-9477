import { base } from "../__core/app";
import { sendEmail } from "../services/email";
import { dbMortgageLeadStore } from "../services/mortgage-lead-store";
import { createMortgageLeadService, mortgageLeadInputSchema } from "../services/mortgage-leads";

const createLead = createMortgageLeadService({ store: dbMortgageLeadStore, notify: (message) => sendEmail(message) });

/** Create-only: there is intentionally no endpoint that lists or reads leads. */
export const mortgageLeads = {
  create: base.input(mortgageLeadInputSchema).handler(({ input, context }) => createLead(input, context.headers)),
};
