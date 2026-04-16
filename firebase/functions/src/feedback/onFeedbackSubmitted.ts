import { onDocumentCreated } from "firebase-functions/firestore";
import * as logger from "firebase-functions/logger";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { sendMail, mailerSecrets } from "../email/mailer";

const RATE_LIMIT_PER_HOUR = 5;

interface FeedbackData {
  userId: string;
  rating: number;
  message: string;
  email?: string;
  platform: string;
  createdAt?: FirebaseFirestore.Timestamp;
}

export const onFeedbackSubmitted = onDocumentCreated(
  {
    document: "feedback/{feedbackId}",
    secrets: mailerSecrets,
    maxInstances: 10,
    timeoutSeconds: 30,
    memory: "256MiB",
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      logger.warn("Feedback event triggered with no data");
      return;
    }

    const feedbackId = event.params.feedbackId;
    const data = snapshot.data() as FeedbackData;

    const validationErrors = validateFeedback(data);
    if (validationErrors.length > 0) {
      logger.error(`Invalid feedback data for ${feedbackId}`, {
        feedbackId,
        errors: validationErrors,
      });
      return;
    }

    logger.info(`Feedback received ${feedbackId}`, {
      feedbackId,
      userId: data.userId,
      rating: data.rating,
      platform: data.platform,
      messageLength: data.message.length,
    });

    if (await isRateLimited(data.userId)) {
      logger.warn(`Rate limit hit for ${data.userId}, skipping email`, {
        feedbackId,
        userId: data.userId,
      });
      return;
    }

    // Prefer the email the user typed in the form; fall back to Firebase Auth lookup.
    const authEmail = await lookupUserEmail(data.userId);
    const contactEmail = data.email || authEmail;

    try {
      const stars = "*".repeat(data.rating) + "-".repeat(5 - data.rating);
      const subject = `[BrightSprouts] ${data.rating}/5 (${stars}) feedback from ${data.platform}`;
      const body = [
        `Rating: ${data.rating}/5`,
        `Platform: ${data.platform}`,
        `User ID: ${data.userId}`,
        `User-provided email: ${data.email ?? "(not provided)"}`,
        `Auth email: ${authEmail ?? "(anonymous or unavailable)"}`,
        `Feedback ID: ${feedbackId}`,
        `Submitted: ${new Date().toISOString()}`,
        "",
        "Message:",
        "---------",
        data.message,
      ].join("\n");

      await sendMail({
        fromLabel: "Feedback",
        subject,
        text: body,
        replyTo: contactEmail ?? undefined,
      });
      logger.info(`Feedback email sent for ${feedbackId}`);
    } catch (error) {
      logger.error(`Failed to send feedback email for ${feedbackId}`, {
        feedbackId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

async function isRateLimited(userId: string): Promise<boolean> {
  if (userId === "anonymous") return false;
  const db = getFirestore();
  const oneHourAgo = Timestamp.fromMillis(Date.now() - 60 * 60 * 1000);
  const recent = await db
    .collection("feedback")
    .where("userId", "==", userId)
    .where("createdAt", ">=", oneHourAgo)
    .count()
    .get();
  return recent.data().count > RATE_LIMIT_PER_HOUR;
}

async function lookupUserEmail(userId: string): Promise<string | null> {
  if (userId === "anonymous") return null;
  try {
    const user = await getAuth().getUser(userId);
    return user.email ?? null;
  } catch {
    return null;
  }
}

function validateFeedback(data: FeedbackData): string[] {
  const errors: string[] = [];

  if (!data.userId || typeof data.userId !== "string") {
    errors.push("Missing or invalid userId");
  }

  if (
    typeof data.rating !== "number" ||
    !Number.isInteger(data.rating) ||
    data.rating < 1 ||
    data.rating > 5
  ) {
    errors.push("Rating must be an integer between 1 and 5");
  }

  if (!data.message || typeof data.message !== "string") {
    errors.push("Missing or invalid message");
  } else if (data.message.length > 2000) {
    errors.push("Message exceeds 2000 character limit");
  }

  if (!data.platform || !["ios", "android"].includes(data.platform)) {
    errors.push("Platform must be 'ios' or 'android'");
  }

  return errors;
}
