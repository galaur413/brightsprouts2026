import { onDocumentCreated } from "firebase-functions/firestore";
import * as logger from "firebase-functions/logger";

interface FeedbackData {
  userId: string;
  rating: number;
  message: string;
  platform: string;
  createdAt?: FirebaseFirestore.Timestamp;
}

/**
 * Triggered when a new feedback document is created in Firestore.
 * Validates the feedback data structure and logs the submission.
 */
export const onFeedbackSubmitted = onDocumentCreated(
  "feedback/{feedbackId}",
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      logger.warn("Feedback event triggered with no data");
      return;
    }

    const feedbackId = event.params.feedbackId;
    const data = snapshot.data() as FeedbackData;

    // Validate feedback data structure
    const validationErrors = validateFeedback(data);
    if (validationErrors.length > 0) {
      logger.error(`Invalid feedback data for ${feedbackId}`, {
        feedbackId,
        errors: validationErrors,
      });
      return;
    }

    // Log feedback submission for analytics and monitoring
    logger.info(`Feedback submitted: ${feedbackId}`, {
      feedbackId,
      userId: data.userId,
      rating: data.rating,
      platform: data.platform,
      messageLength: data.message.length,
    });

    // Future: Send notification to admin (Phase 8)
    // Future: Aggregate feedback metrics
  }
);

/**
 * Validates the feedback document data structure.
 */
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
  }

  if (!data.platform || !["ios", "android"].includes(data.platform)) {
    errors.push("Platform must be 'ios' or 'android'");
  }

  return errors;
}
