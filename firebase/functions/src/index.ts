import { initializeApp } from "firebase-admin/app";

// Initialize Firebase Admin SDK
initializeApp();

// Auth triggers
export { onUserCreated } from "./auth/onUserCreated";
export { onAccountDeleted } from "./account/onAccountDeleted";

// Firestore triggers
export { onFeedbackSubmitted } from "./feedback/onFeedbackSubmitted";
export { onPackRequestSubmitted } from "./feedback/onPackRequestSubmitted";
export { onReportedShareSubmitted } from "./sharing/onReportedShareSubmitted";

// Scheduled functions
export { trialReminder } from "./notifications/trialReminder";
