# Session Context

## User Prompts

### Prompt 1

Implement the following plan:

# Fix Missing Login Experience — Implementation

## Context
App skips auth on TestFlight because `isFirebaseConfigured` was false (no env vars in EAS build). User has completed Step 1 (EAS Secrets). Remaining: code changes.

## Step 1: EAS Secrets — DONE (user completed)

## Step 2: Add GoogleSignin.configure() in App.tsx
**File:** `src/App.tsx`
- Import `GoogleSignin` from `@react-native-google-signin/google-signin`
- Call `GoogleSignin.configure({ webClientId...

### Prompt 2

Do I need to update EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?

### Prompt 3

I have almost reached my max of expo builds, how do I work around that?

### Prompt 4

I have a new idea to reduce some barriers for people starting their experience with BrightSprouts. I would like to move account creation until after or during they upgrade their plan. That way we remove one step from onboarding, their one custom game gets saved to their device and we remove complexity until they start paying for a plan. What are your thoughts on this? Push me and ask me questions.

### Prompt 5

1. For one, I lke it to be a sign-up + payment in a signle screen 2. no game progression 3. yes migrate device only data to firebase 4. yes 5. I don't know what age gate we have right now other then accessing the parent only screens which should remain 6. yes

### Prompt 6

[Request interrupted by user for tool use]

