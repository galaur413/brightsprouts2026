import * as nodemailer from "nodemailer";
import { defineSecret } from "firebase-functions/params";

export const GMAIL_USER = defineSecret("GMAIL_USER");
export const GMAIL_APP_PASSWORD = defineSecret("GMAIL_APP_PASSWORD");
// Optional: emails appear to come from this address instead of GMAIL_USER.
// The alias MUST be added to the Gmail "Send mail as" list and verified,
// otherwise Gmail silently rewrites the From header back to GMAIL_USER.
// If GMAIL_SEND_AS is empty, we fall back to GMAIL_USER.
export const GMAIL_SEND_AS = defineSecret("GMAIL_SEND_AS");

// Gmail SMTP requires an App Password (not the account password).
// Set via: firebase functions:secrets:set GMAIL_USER
//         firebase functions:secrets:set GMAIL_APP_PASSWORD
//         firebase functions:secrets:set GMAIL_SEND_AS  (optional alias)
// Generate app password at: https://myaccount.google.com/apppasswords
//
// Gmail free-tier sending limit is 500 messages per day which is well
// above the expected volume for feedback + moderation notifications.

export const mailerSecrets = [GMAIL_USER, GMAIL_APP_PASSWORD, GMAIL_SEND_AS];

const FROM_NAME = "BrightSprouts";
const DEFAULT_TO = "support@brightsproutsapp.com";

export interface MailOptions {
  to?: string;
  subject: string;
  text: string;
  replyTo?: string | string[];
  fromLabel?: string;
}

export async function sendMail(opts: MailOptions): Promise<void> {
  const user = GMAIL_USER.value();
  const pass = GMAIL_APP_PASSWORD.value();
  if (!user || !pass) {
    throw new Error("Gmail credentials not configured");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  const fromLabel = opts.fromLabel
    ? `${opts.fromLabel} via ${FROM_NAME}`
    : FROM_NAME;

  // Prefer the configured Send-as alias so outbound mail reads as coming
  // from support@brightsproutsapp.com rather than the authenticated Gmail.
  const sendAs = safeSecret(GMAIL_SEND_AS) || user;

  await transporter.sendMail({
    from: `"${fromLabel}" <${sendAs}>`,
    to: opts.to ?? DEFAULT_TO,
    replyTo: opts.replyTo,
    subject: sanitizeSubject(opts.subject),
    text: opts.text,
  });
}

function safeSecret(secret: { value: () => string }): string {
  try {
    return secret.value();
  } catch {
    return "";
  }
}

function sanitizeSubject(subject: string): string {
  return subject.replace(/[\r\n]/g, " ").slice(0, 200);
}
