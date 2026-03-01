# Post-Upgrade Bug Fixes (2026-02-28)

Sandbox testing with user `glauringson@gmail.com` (premium, 3 custom games) surfaced four bugs. Three share a root cause: purchase status stored locally only, not synced to Firestore.

---

## Bug 1: Sign Out / Delete Account Buttons Missing for Premium Users

**Symptom:** ParentControls shows "Guest" + PREMIUM badge, but no Sign Out or Delete Account buttons.

**Root Cause:** `isAuthenticated === false` (Firebase auth session expired) but `subscriptionStatus === 'premium'` (StoreKit check on launch). The account buttons were gated behind `isAuthenticated` only, so premium users with expired auth sessions saw nothing.

**Fix (`src/screens/ParentControlsScreen.tsx`):**
- Added a third branch: when `!isAuthenticated && subscriptionStatus === 'premium'`, show a re-auth prompt ("Your session expired. Sign in to manage your account.") with a platform-specific sign-in button (Apple on iOS, Google on Android).
- Re-auth uses the existing `handleSignIn()` flow (same as "Already have an account?" link), which restores the Firebase session and migrates local games.
- After sign-in, the screen re-renders with `isAuthenticated === true` and shows the standard Sign Out / Delete Account buttons.

---

## Bug 2: Letter "G" Sounds Like "C"

**Symptom:** In alphabet packs, the TTS prompt for "G" sounds like "see" or "C".

**Root Cause:** `letterPhonetics` map had `G: 'jee'` — iOS TTS pronounces the soft "j" as an "s" sound.

**Fix (`src/services/media/ttsService.ts`):**
- Changed `G: 'jee'` → `G: 'gee'` (hard G, matches natural pronunciation).

---

## Bug 3: Language Change Resets Subscription — Locks Reappear (CRITICAL)

**Symptom:** User purchases premium → changes language → pack locks reappear.

**Root Cause:** `setSubscriptionStatus('premium')` only wrote to Zustand/AsyncStorage (local). When the user changed language, `updateUserProfile()` wrote to Firestore, which triggered `onSnapshot` → `syncFromFirestore()`. Firestore doc had no `subscriptionStatus` field → defaulted to `'free'`, overwriting the local premium status.

**Fix (`src/stores/userProfileStore.ts`):**
- Added Firestore sync to `setSubscriptionStatus()`, matching the existing pattern used by `setDisplayName()` and `setLanguage()`:
  ```typescript
  const userId = useAuthStore.getState().user?.uid;
  if (userId) {
    firestoreService.updateUserProfile(userId, { subscriptionStatus: status }).catch(() => {});
  }
  ```
- Now every call to `setSubscriptionStatus` (from purchase, restore, or app-launch IAP check) persists to Firestore. When `syncFromFirestore()` runs, it reads the correct status.

---

## Bug 4: "Upload Failed" After Creating Custom Game

**Symptom:** Premium user creates a custom game → sees "Upload Failed - Check your connection and try again."

**Root Cause:** `saveGameWithUpload()` requires a valid Firebase auth token. If the token is stale/expired (same root as Bug 1), Firebase Storage security rules deny the upload. The error was caught and shown as an alert, but the game was never saved locally — the user lost their work.

**Fix (`src/screens/AddImageVoiceCueScreen.tsx`):**
- Reordered save logic: **always save locally first** via `addGame(game)`, then attempt cloud upload.
- If upload succeeds, update local game with cloud URLs via `updateGame(game.id, uploadedGame)`.
- If upload fails, silently continue — game is already saved locally and will sync on next app launch when auth is restored.
- Navigation to MainScreen always happens regardless of upload result.
- Added `updateGame` selector from `useGameStore`.

---

## Files Changed

| File | Lines Changed | Bug |
|------|--------------|-----|
| `src/services/media/ttsService.ts:51` | 1 | #2 |
| `src/stores/userProfileStore.ts:57-65` | +6 | #3 |
| `src/screens/AddImageVoiceCueScreen.tsx:172-206` | ~20 | #4 |
| `src/screens/ParentControlsScreen.tsx:295-345,508-522` | ~30 | #1 |

## Verification Steps

1. **Bug 3:** Purchase → check Firestore `users/{uid}` for `subscriptionStatus: 'premium'` → change language → locks should NOT reappear
2. **Bug 2:** Play alphabet-a-i → "G" prompt should clearly say "gee"
3. **Bug 4:** Create custom game → should save without error alert → game appears on MainScreen
4. **Bug 1:** Kill app, relaunch with expired auth → ParentControls shows re-auth button → sign in → Sign Out/Delete appear
