import { onDocumentCreated } from "firebase-functions/firestore";
import { defineSecret } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { ImageAnnotatorClient, protos } from "@google-cloud/vision";
import { Resend } from "resend";

const RESEND_API_KEY = defineSecret("RESEND_API_KEY");

const OWNER_EMAIL = "garrett@lauringson.com";
const FROM_EMAIL = "BrightSprouts Moderation <feedback@brightsproutsapp.com>";

// SafeSearch returns one of: UNKNOWN, VERY_UNLIKELY, UNLIKELY, POSSIBLE, LIKELY, VERY_LIKELY.
// We auto-revoke if any of the "no-go" categories come back LIKELY or VERY_LIKELY.
const BLOCK_LIKELIHOODS = new Set(["LIKELY", "VERY_LIKELY"]);
const CHECKED_CATEGORIES = ["adult", "violence", "racy", "medical"] as const;

// Runs SafeSearch against every tile image + cover. Cloud Vision bills per
// image per feature, so cap image count defensively.
const MAX_IMAGES_PER_PACK = 12;

interface SharedPackTile {
  index: number;
  imageUrl?: string;
  imageThumbnailUrl?: string;
  audioUrl?: string;
  label?: string;
}

interface SharedPackData {
  shareCode: string;
  ownerId: string;
  gameId: string;
  name: string;
  coverImageUrl?: string;
  tiles?: SharedPackTile[];
  creatorDisplayName?: string;
  revokedAt?: FirebaseFirestore.Timestamp | null;
}

export const onSharedPackCreated = onDocumentCreated(
  {
    document: "sharedPacks/{shareCode}",
    secrets: [RESEND_API_KEY],
    maxInstances: 10,
    timeoutSeconds: 120,
    memory: "512MiB",
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const shareCode = event.params.shareCode;
    const data = snapshot.data() as SharedPackData;

    if (data.revokedAt) {
      logger.info(`Share ${shareCode} already revoked; skipping moderation`);
      return;
    }

    const urls = collectImageUrls(data);
    if (urls.length === 0) {
      logger.warn(`No images to moderate for ${shareCode}`);
      return;
    }

    logger.info(`Moderating shared pack ${shareCode}`, {
      shareCode,
      imageCount: urls.length,
    });

    try {
      const client = new ImageAnnotatorClient();
      const flagged: Array<{ url: string; reasons: string[] }> = [];

      for (const url of urls) {
        const reasons = await scanImage(client, url);
        if (reasons.length > 0) flagged.push({ url, reasons });
      }

      if (flagged.length === 0) {
        logger.info(`Shared pack ${shareCode} cleared moderation`);
        return;
      }

      await autoRevoke(shareCode, flagged);
      await sendModerationEmail({ shareCode, data, flagged });
    } catch (error) {
      logger.error(`Moderation failed for ${shareCode}`, {
        shareCode,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

function collectImageUrls(data: SharedPackData): string[] {
  const urls: string[] = [];
  if (data.coverImageUrl && data.coverImageUrl.startsWith("http")) {
    urls.push(data.coverImageUrl);
  }
  for (const tile of data.tiles ?? []) {
    if (tile.imageUrl && tile.imageUrl.startsWith("http")) {
      urls.push(tile.imageUrl);
    }
    if (urls.length >= MAX_IMAGES_PER_PACK) break;
  }
  return urls.slice(0, MAX_IMAGES_PER_PACK);
}

async function scanImage(
  client: ImageAnnotatorClient,
  url: string,
): Promise<string[]> {
  const [result] = await client.safeSearchDetection(url);
  const annotation = result.safeSearchAnnotation;
  if (!annotation) return [];

  const reasons: string[] = [];
  for (const category of CHECKED_CATEGORIES) {
    const value = annotation[category];
    if (typeof value === "string" && BLOCK_LIKELIHOODS.has(value)) {
      reasons.push(`${category}=${value}`);
    } else if (
      typeof value === "number" &&
      // protobuf enum values for LIKELY/VERY_LIKELY are 4 and 5
      (value === protos.google.cloud.vision.v1.Likelihood.LIKELY ||
        value === protos.google.cloud.vision.v1.Likelihood.VERY_LIKELY)
    ) {
      reasons.push(`${category}=${value === 5 ? "VERY_LIKELY" : "LIKELY"}`);
    }
  }
  return reasons;
}

async function autoRevoke(
  shareCode: string,
  flagged: Array<{ url: string; reasons: string[] }>,
): Promise<void> {
  const db = getFirestore();
  await db.collection("sharedPacks").doc(shareCode).update({
    revokedAt: FieldValue.serverTimestamp(),
    moderationFlagged: true,
    moderationReasons: flagged.flatMap((f) => f.reasons),
  });
  logger.warn(`Auto-revoked share ${shareCode} due to moderation`, {
    shareCode,
    flaggedCount: flagged.length,
  });
}

async function sendModerationEmail(params: {
  shareCode: string;
  data: SharedPackData;
  flagged: Array<{ url: string; reasons: string[] }>;
}): Promise<void> {
  const { shareCode, data, flagged } = params;
  const resend = new Resend(RESEND_API_KEY.value());

  const subject = sanitizeSubject(
    `[BrightSprouts] Pack auto-revoked by moderation: ${shareCode}`
  );
  const body = [
    `A shared pack was automatically revoked by Cloud Vision SafeSearch.`,
    "",
    `Share code: ${shareCode}`,
    `Pack name: ${data.name}`,
    `Owner uid: ${data.ownerId}`,
    `Creator display name: ${data.creatorDisplayName ?? "(unknown)"}`,
    "",
    "Flagged images:",
    ...flagged.map(
      (f, i) => `  ${i + 1}. ${f.url}\n     reasons: ${f.reasons.join(", ")}`,
    ),
    "",
    "Review in Firebase Console -> Firestore -> sharedPacks/" + shareCode,
    "If this was a false positive, clear revokedAt/moderationFlagged on the doc.",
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
