import { onDocumentCreated } from "firebase-functions/firestore";
import { defineSecret } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { Resend } from "resend";

const RESEND_API_KEY = defineSecret("RESEND_API_KEY");

const OWNER_EMAIL = "garrett@lauringson.com";
const FROM_EMAIL = "BrightSprouts Moderation <feedback@brightsproutsapp.com>";

interface ReportedShareData {
  shareCode: string;
  reporterId: string;
  reason: string;
  platform?: string;
  createdAt?: FirebaseFirestore.Timestamp;
}

export const onReportedShareSubmitted = onDocumentCreated(
  {
    document: "reportedShares/{reportId}",
    secrets: [RESEND_API_KEY],
    maxInstances: 10,
    timeoutSeconds: 30,
    memory: "256MiB",
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const reportId = event.params.reportId;
    const data = snapshot.data() as ReportedShareData;

    if (!data.shareCode || !data.reporterId) {
      logger.error(`Invalid report ${reportId}`, { reportId });
      return;
    }

    logger.info(`Pack reported ${reportId}`, {
      reportId,
      shareCode: data.shareCode,
      reporterId: data.reporterId,
    });

    const [reporterEmail, pack] = await Promise.all([
      lookupUserEmail(data.reporterId),
      fetchSharedPack(data.shareCode),
    ]);

    try {
      await sendReportEmail({
        reportId,
        data,
        reporterEmail,
        packName: pack?.name ?? "(unknown)",
        packOwnerId: pack?.ownerId ?? "(unknown)",
        packCreator: pack?.creatorDisplayName ?? "(unknown)",
      });
      logger.info(`Report email sent for ${reportId}`);
    } catch (error) {
      logger.error(`Failed to send report email for ${reportId}`, {
        reportId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

async function lookupUserEmail(userId: string): Promise<string | null> {
  try {
    const user = await getAuth().getUser(userId);
    return user.email ?? null;
  } catch {
    return null;
  }
}

async function fetchSharedPack(shareCode: string): Promise<{
  name: string;
  ownerId: string;
  creatorDisplayName: string;
} | null> {
  try {
    const doc = await getFirestore().collection("sharedPacks").doc(shareCode).get();
    if (!doc.exists) return null;
    const data = doc.data() ?? {};
    return {
      name: (data.name as string) ?? "",
      ownerId: (data.ownerId as string) ?? "",
      creatorDisplayName: (data.creatorDisplayName as string) ?? "",
    };
  } catch {
    return null;
  }
}

async function sendReportEmail(params: {
  reportId: string;
  data: ReportedShareData;
  reporterEmail: string | null;
  packName: string;
  packOwnerId: string;
  packCreator: string;
}): Promise<void> {
  const { reportId, data, reporterEmail, packName, packOwnerId, packCreator } = params;
  const resend = new Resend(RESEND_API_KEY.value());

  const subject = sanitizeSubject(
    `[BrightSprouts] URGENT: Pack reported (${data.shareCode})`
  );

  const body = [
    "A shared pack has been reported and needs review.",
    "",
    `Share code: ${data.shareCode}`,
    `Pack name: ${packName}`,
    `Pack owner (uid): ${packOwnerId}`,
    `Pack creator display name: ${packCreator}`,
    `Reporter uid: ${data.reporterId}`,
    `Reporter email: ${reporterEmail ?? "(unavailable)"}`,
    `Platform: ${data.platform ?? "(unknown)"}`,
    `Reason code: ${data.reason}`,
    `Report ID: ${reportId}`,
    `Submitted: ${new Date().toISOString()}`,
    "",
    "Review in Firebase Console → Firestore → sharedPacks/" + data.shareCode,
    "To revoke the pack, set revokedAt on that doc.",
  ].join("\n");

  await resend.emails.send({
    from: FROM_EMAIL,
    to: [OWNER_EMAIL],
    subject,
    text: body,
  });
}

function sanitizeSubject(subject: string): string {
  return subject.replace(/[\r\n]/g, " ").slice(0, 200);
}
