/** Minimal Resend HTTP client. Never throws: callers record the returned status. */
export type EmailStatus = "sent" | "not_configured" | "failed";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

type Env = Record<string, string | undefined>;

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

export function emailConfigured(env: Env = process.env) {
  return Boolean(env.RESEND_API_KEY?.trim() && env.LEAD_NOTIFICATION_FROM?.trim());
}

export async function sendEmail(
  message: EmailMessage,
  env: Env = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<EmailStatus> {
  if (!emailConfigured(env)) return "not_configured";
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.LEAD_NOTIFICATION_FROM!.trim(),
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
