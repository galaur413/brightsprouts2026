import { onDocumentCreated } from "firebase-functions/firestore";
import { defineSecret } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { Resend } from "resend";

const RESEND_API_KEY = defineSecret("RESEND_API_KEY");

const OWNER_EMAIL = "garrett@lauringson.com";
const FROM_EMAIL = "BrightSprouts Pack Requests <feedback@brightsproutsapp.com>";
const RATE_LIMIT_PER_HOUR = 5;

interface PackRequestData {
  userId: string;
  suggestion: string;
  email?: string;
  platform: string;
  createdAt?: FirebaseFirestore.Timestamp;
}

export const onPackRequestSubmitted = onDocumentCreated(
  {
    document: "pack-requests/{requestId}",
    secrets: [RESEND_API_KEY],
    maxInstances: 10,
    timeoutSeconds: 30,
    memory: "256MiB",
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      logger.warn("Pack request event triggered with no data");
      return;
    }

    const requestId = event.params.requestId;
    const data = snapshot.data() as PackRequestData;

    const validationErrors = validatePackRequest(data);
    if (validationErrors.length > 0) {
      logger.error(`Invalid pack request data for ${requestId}`, {
        requestId,
        errors: validationErrors,
      });
      return;
    }

    logger.info(`Pack request received ${requestId}`, {
      requestId,
      userId: data.userId,
      platform: data.platform,
      suggestionLength: data.suggestion.length,
    });

    if (await isRateLimited(data.userId)) {
      logger.warn(`Rate limit hit for ${data.userId}, skipping email`, {
        requestId,
        userId: data.userId,
      });
      return;
    }

    const userEmail = data.email ?? (await lookupUserEmail(data.userId));

    try {
      await sendPackRequestEmail({ requestId, data, userEmail });
      logger.info(`Pack request email sent for ${requestId}`);
    } catch (error) {
      logger.error(`Failed to send pack request email for ${requestId}`, {
        requestId,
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
    .collection("pack-requests")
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

async function sendPackRequestEmail(params: {
  requestId: string;
  data: PackRequestData;
  userEmail: string | null;
}): Promise<void> {
  const { requestId, data, userEmail } = params;
  const resend = new Resend(RESEND_API_KEY.value());

  const subject = sanitizeSubject(
    `[BrightSprouts] New pack request from ${data.platform}`
  );

  const body = [
    `Platform: ${data.platform}`,
    `User ID: ${data.userId}`,
    `User email: ${userEmail ?? "(anonymous or unavailable)"}`,
    `Request ID: ${requestId}`,
    `Submitted: ${new Date().toISOString()}`,
    "",
    "Suggestion:",
    "-----------",
    data.suggestion,
  ].join("\n");

  const replyTo = userEmail ? [userEmail] : undefined;

  await resend.emails.send({
    from: FROM_EMAIL,
    to: [OWNER_EMAIL],
    replyTo,
    subject,
    text: body,
  });
}

function sanitizeSubject(subject: string): string {
  return subject.replace(/[\r\n]/g, " ").slice(0, 200);
}

function validatePackRequest(data: PackRequestData): string[] {
  const errors: string[] = [];

  if (!data.userId || typeof data.userId !== "string") {
    errors.push("Missing or invalid userId");
  }

  if (!data.suggestion || typeof data.suggestion !== "string") {
    errors.push("Missing or invalid suggestion");
  } else if (data.suggestion.length > 2000) {
    errors.push("Suggestion exceeds 2000 character limit");
  }

  if (!data.platform || !["ios", "android"].includes(data.platform)) {
    errors.push("Platform must be 'ios' or 'android'");
  }

  return errors;
}
