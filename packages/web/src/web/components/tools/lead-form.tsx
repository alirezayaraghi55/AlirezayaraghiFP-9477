import { useId, useRef, useState, type FormEvent } from "react";
import { CalendarCheck, Download, LoaderCircle } from "lucide-react";
import { downloadPlanPdf } from "./pdf";

type Status = "idle" | "saving" | "downloading" | "done" | "failed" | "pdf-failed";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export type LeadPdf = { title: string; summary: string[]; notes: string[]; disclaimer?: string; beforeLabel?: string };
export type LeadFields = { name: string; email: string; website?: string };

/** Saves the visitor's request first; the PDF downloads only after the save succeeds. Nothing is kept in the browser. */
export function LeadForm({
  title,
  intro,
  privacy,
  disclaimer,
  doneText,
  reviewLabel,
  save,
  pdf,
}: {
  title: string;
  intro: string;
  privacy: string;
  disclaimer: string;
  doneText: string;
  reviewLabel: string;
  /** Sends the lead; must reject on failure so the PDF is not downloaded. */
  save: (fields: LeadFields) => Promise<unknown>;
  pdf: LeadPdf;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const busy = useRef(false);
  const pending = status === "saving" || status === "downloading";

  const download = async () => {
    setStatus("downloading");
    try {
      await downloadPlanPdf({ ...pdf, rootId: "tool-results" });
      setStatus("done");
    } catch {
      setStatus("pdf-failed");
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    if (saved) {
      busy.current = true;
      await download();
      busy.current = false;
      return;
    }
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Enter your name.";
    if (!EMAIL.test(email.trim())) next.email = "Enter a valid email address.";
    setErrors(next);
    if (next.name || next.email) return;
    busy.current = true;
    setStatus("saving");
    try {
      await save({ name: name.trim(), email: email.trim(), ...(website ? { website } : {}) });
      setSaved(true);
      await download();
    } catch (error) {
      const text = error instanceof Error ? error.message : "";
      setMessage(
        /too many/i.test(text)
          ? "Too many requests from this connection. Please wait a few minutes and try again."
          : "We couldn’t save your request, so the PDF was not downloaded. Please check your details and try again.",
      );
      setStatus("failed");
    } finally {
      busy.current = false;
    }
  };
  const statusText = {
    idle: "",
    saving: "Saving your request…",
    downloading: "Saved. Your PDF is being created and will download shortly…",
    done: doneText,
    failed: message,
    "pdf-failed": "Your request was saved, but the PDF could not be created. Select “Download again” to retry.",
  }[status];
  return (
    <section className="tool-card lead-card" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p>{intro}</p>
      <form className="lead-form" onSubmit={submit} noValidate>
        <label htmlFor={`${id}-name`}>
          Name
          <input
            id={`${id}-name`}
            name="name"
            aria-label="Name"
            autoComplete="name"
            required
            maxLength={100}
            value={name}
            disabled={pending || saved}
            aria-invalid={errors.name ? "true" : undefined}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && (
            <span className="lead-error" id={`${id}-name-error`}>
              {errors.name}
            </span>
          )}
        </label>
        <label htmlFor={`${id}-email`}>
          Email
          <input
            id={`${id}-email`}
            name="email"
            aria-label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
            value={email}
            disabled={pending || saved}
            aria-invalid={errors.email ? "true" : undefined}
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errors.email && (
            <span className="lead-error" id={`${id}-email-error`}>
              {errors.email}
            </span>
          )}
        </label>
        <div className="lead-honeypot" aria-hidden="true">
          <label htmlFor={`${id}-website`}>Leave this field empty</label>
          <input
            id={`${id}-website`}
            name="website"
            aria-label="Leave this field empty"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
        <p className="lead-privacy">{privacy}</p>
        <div className="lead-actions">
          <button type="submit" className="tool-button" disabled={pending} aria-busy={pending}>
            {pending ? <LoaderCircle className="spin" size={18} /> : <Download size={18} />}
            {status === "saving" ? "Saving…" : status === "downloading" ? "Creating PDF…" : saved ? "Download again" : "Save and download PDF"}
          </button>
          <a className="lead-review" href="/#contact">
            <CalendarCheck size={18} aria-hidden="true" /> {reviewLabel}
          </a>
        </div>
        <output className={`lead-status${status === "failed" || status === "pdf-failed" ? " failed" : ""}`} aria-live="polite" hidden={!statusText}>
          {statusText}
        </output>
        <p className="lead-disclaimer">{disclaimer}</p>
      </form>
    </section>
  );
}
