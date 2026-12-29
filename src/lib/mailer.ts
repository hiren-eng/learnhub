// Outbound email. Resend when it's configured, otherwise a logged simulation so
// local and unconfigured deploys stay usable (same approach as
// src/app/api/auth/forgot-password/route.ts).
//
// Nothing here throws: a failed send is a value, never an exception, so callers
// can record per-recipient outcomes without wrapping every call.

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export type SendResult =
  | { ok: true; simulated: boolean }
  | { ok: false; error: string };

/** True when a usable Resend key is present (placeholders don't count). */
export function mailerConfigured(): boolean {
  const key = process.env.RESEND_API_KEY;
  return Boolean(key) && !key!.includes("placeholder") && key !== "re_xxxx";
}

export function defaultFrom(): string {
  return process.env.EMAIL_FROM ?? "LearnHub <onboarding@resend.dev>";
}

export async function sendEmail({ to, subject, html, from }: SendEmailInput): Promise<SendResult> {
  if (!mailerConfigured()) {
    // Surface the delivery in server logs (pm2 logs learnhub) rather than failing.
    console.log(`[mailer:simulated] → ${to} · ${subject}`);
    return { ok: true, simulated: true };
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY!);
    const res = await resend.emails.send({
      from: from ?? defaultFrom(),
      to,
      subject,
      html,
    });
    if (res.error) return { ok: false, error: res.error.message ?? "Resend rejected the message." };
    return { ok: true, simulated: false };
  } catch (err) {
    return { ok: false, error: (err as Error).message || "Send failed." };
  }
}

export interface BulkRecipient {
  userId: string;
  email: string;
  name?: string | null;
}

export interface BulkOutcome {
  userId: string;
  email: string;
  ok: boolean;
  simulated: boolean;
  error?: string;
}

const CONCURRENCY = 4;

/**
 * Sends one message per recipient with a small concurrency cap, so a large
 * audience doesn't open hundreds of sockets or trip provider rate limits.
 * `render` builds the body per recipient (for personalisation).
 */
export async function sendBulk(
  recipients: BulkRecipient[],
  render: (r: BulkRecipient) => { subject: string; html: string },
  from?: string
): Promise<BulkOutcome[]> {
  const outcomes: BulkOutcome[] = [];
  let cursor = 0;

  async function worker() {
    while (cursor < recipients.length) {
      const r = recipients[cursor++];
      const { subject, html } = render(r);
      const res = await sendEmail({ to: r.email, subject, html, from });
      outcomes.push(
        res.ok
          ? { userId: r.userId, email: r.email, ok: true, simulated: res.simulated }
          : { userId: r.userId, email: r.email, ok: false, simulated: false, error: res.error }
      );
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, recipients.length) }, () => worker())
  );
  return outcomes;
}
