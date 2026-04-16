import { onDocumentCreated } from "firebase-functions/firestore";
import * as logger from "firebase-functions/logger";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { sendMail, mailerSecrets } from "../email/mailer";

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
    secrets: mailerSecrets,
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
      const subject = `[BrightSprouts] URGENT: Pack reported (${data.shareCode})`;
      const body = [
        "A shared pack has been reported and needs review.",
        "",
        `Share code: ${data.shareCode}`,
        `Pack name: ${pack?.name ?? "(unknown)"}`,
        `Pack owner (uid): ${pack?.ownerId ?? "(unknown)"}`,
        `Pack creator display name: ${pack?.creatorDisplayName ?? "(unknown)"}`,
        `Reporter uid: ${data.reporterId}`,
        `Reporter email: ${reporterEmail ?? "(unavailable)"}`,
        `Platform: ${data.platform ?? "(unknown)"}`,
        `Reason code: ${data.reason}`,
        `Report ID: ${reportId}`,
        `Submitted: ${new Date().toISOString()}`,
        "",
        "Review in Firebase Console -> Firestore -> sharedPacks/" + data.shareCode,
        "To revoke the pack, set revokedAt on that doc.",
      ].join("\n");

      await sendMail({
        fromLabel: "Moderation",
        subject,
        text: body,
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
