import { onSchedule } from "firebase-functions/scheduler";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";

/**
 * Scheduled Cloud Function that runs daily to check for users
 * whose trial subscription is expiring in 1 day.
 *
 * Runs every day at 9:00 AM UTC.
 */
export const trialReminder = onSchedule(
  {
    schedule: "0 9 * * *",
    timeZone: "UTC",
    retryCount: 3,
  },
  async () => {
    const db = getFirestore();

    logger.info("Starting trial reminder check");

    try {
      // Query users with active trial subscriptions
      const trialUsersSnapshot = await db
        .collection("users")
        .where("subscriptionStatus", "==", "trial")
        .get();

      if (trialUsersSnapshot.empty) {
        logger.info("No users with trial subscriptions found");
        return;
      }

      const now = Timestamp.now();
      const oneDayFromNow = new Timestamp(
        now.seconds + 24 * 60 * 60,
        now.nanoseconds
      );

      const usersNeedingReminder: Array<{
        uid: string;
        email: string;
        displayName: string;
      }> = [];

      for (const doc of trialUsersSnapshot.docs) {
        const userData = doc.data();

        // Check if the user has a trialEndDate and if it falls within the next 24 hours
        if (userData.trialEndDate) {
          const trialEnd = userData.trialEndDate as Timestamp;
          if (trialEnd.seconds > now.seconds && trialEnd.seconds <= oneDayFromNow.seconds) {
            usersNeedingReminder.push({
              uid: doc.id,
              email: userData.email ?? "",
              displayName: userData.displayName ?? "",
            });
          }
        }
      }

      logger.info(
        `Found ${usersNeedingReminder.length} users with trials expiring in 24 hours`,
        {
          totalTrialUsers: trialUsersSnapshot.size,
          usersNeedingReminder: usersNeedingReminder.length,
        }
      );

      // Stub: Log users who need reminders
      // Actual push notification implementation in Phase 8
      for (const user of usersNeedingReminder) {
        logger.info(`Trial expiring soon for user ${user.uid}`, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
      }
    } catch (error) {
      logger.error("Trial reminder check failed", { error });
      throw error;
    }
  }
);
