import { LeadForm, type LeadPdf } from "./lead-form";
import { useCreateEducationLead } from "../../queries/education-leads";
import { LEAD_NOTICE_VERSION } from "../../../api/services/education-lead-notice";
import type { PlanSummary } from "../../../api/services/education-leads";

export const LEAD_DISCLAIMER = "For illustration only; not financial advice. Returns are not guaranteed.";

/** Education PDF form: the shared lead form with the education notice and plan summary. */
export function EducationLeadForm({ plan, pdf }: { plan: PlanSummary; pdf: LeadPdf }) {
  const mutation = useCreateEducationLead();
  return (
    <LeadForm
      title="Get this plan as a PDF"
      intro="Enter your name and email to download a copy of these results. Ali will receive your request so he can answer questions about it."
      privacy="Privacy: we save your name, email and a short plan summary (children’s ages, totals and province, never their names) so Ali can follow up about this plan. Downloading does not sign you up for marketing. Nothing you type here is stored in this browser."
      disclaimer={LEAD_DISCLAIMER}
      doneText="Saved. Your PDF has downloaded. Ali has your request and will only follow up about this plan."
      reviewLabel="Book a free review with Ali"
      save={(fields) => mutation.mutateAsync({ ...fields, noticeVersion: LEAD_NOTICE_VERSION, plan })}
      pdf={pdf}
    />
  );
}
