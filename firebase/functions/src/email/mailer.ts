import * as nodemailer from "nodemailer";
import { defineSecret } from "firebase-functions/params";

export const GMAIL_USER = defineSecret("GMAIL_USER");
export const GMAIL_APP_PASSWORD = defineSecret("GMAIL_APP_PASSWORD");

// Gmail SMTP requires an App Password (not the account password).
// Set via: firebase functions:secrets:set GMAIL_USER
//         firebase functions:secrets:set GMAIL_APP_PASSWORD
// Generate app password at: https://myaccount.google.com/apppasswords
//
// Gmail free-tier sending limit is 500 messages per day which is well
// above the expected volume for feedback + moderation notifications.

export const mailerSecrets = [GMAIL_USER, GMAIL_APP_PASSWORD];

const FROM_NAME = "BrightSprouts";
const DEFAULT_TO = "garrett@lauringson.com";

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

  await transporter.sendMail({
    from: `"${fromLabel}" <${user}>`,
    to: opts.to ?? DEFAULT_TO,
    replyTo: opts.replyTo,
    subject: sanitizeSubject(opts.subject),
    text: opts.text,
  });
}

function sanitizeSubject(subject: string): string {
  return subject.replace(/[\r\n]/g, " ").slice(0, 200);
}
