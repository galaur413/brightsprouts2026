import firebase from '@react-native-firebase/app';

// Native Firebase SDK auto-initializes from GoogleService-Info.plist (iOS)
// and google-services.json (Android). No manual configuration needed.
// When config files are missing, the default app won't exist.
let configured = false;
try {
  configured = firebase.apps.length > 0;
} catch {
  configured = false;
}

/** True when Firebase is configured via native plist/json files */
export const isFirebaseConfigured = configured;
