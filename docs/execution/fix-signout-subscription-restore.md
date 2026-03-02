# Fix Three Testing Bugs: Sign-Out, Subscription Status, Restore Alert

**Date:** 2026-03-01

## Summary

Three bugs found during TestFlight testing of the latest build (post-Firestore sync fixes). All three are now fixed.

---

## Bug 1: Sign-Out Does Nothing

**Symptom:** Tapping "Sign Out" in ParentControls appeared to do nothing — no confirmation, and sometimes state races after sign-out caused unexpected behavior.

**Root cause:** Two issues:
1. `useAuth.ts` — The `onAuthStateChanged` unsubscribe function was returned from `.then()` but never captured. The cleanup only cleared the timeout, so the auth listener kept firing after sign-out, causing a state race during navigation.
2. `ParentControlsScreen.tsx` — No confirmation dialog before sign-out.

**Fix:**
- **`src/hooks/useAuth.ts`**: Store the `onAuthStateChanged` unsubscribe in a `useRef`. Call `unsubscribeRef.current?.()` in the useEffect cleanup alongside `clearTimeout`.
- **`src/screens/ParentControlsScreen.tsx`**: Wrap `handleSignOut` in `Alert.alert("Sign Out?")` with Cancel + destructive "Sign Out" buttons. Added `console.warn` in catch block for debugging.

---

## Bug 2: Stale "Free" Status After Subscribing

**Symptom:** ParentControls shows "Free" + "UPGRADE" button for a user who has an active StoreKit subscription. Tapping Continue triggers a StoreKit "item already owned" error.

**Root cause:** AsyncStorage had stale `subscriptionStatus: 'free'` from the old Firestore sync bug. The IAP check on app launch (`App.tsx` line 88-91) only called `setSubscriptionStatus('premium')` when StoreKit returned true — it never explicitly set `'free'`, but more importantly it never overwrote the stale value when the check returned true due to timing.

**Fix (two parts):**

### Part A — Always sync status on launch
- **`src/App.tsx`**: Changed the launch IAP check from conditional (`if (isPremium)`) to unconditional: `setSubscriptionStatus(isPremium ? 'premium' : 'free')`. This ensures stale values are always overwritten.

### Part B — Guard against "already owned" on purchase screen
- **`src/modals/StartTrialModal.tsx` — `handleContinue`**:
  - Before attempting purchase, calls `iapService.checkCurrentPremiumStatus()`. If already premium → sets status, shows "Already Subscribed" alert, dismisses on OK.
  - In catch block: detects "already owned" StoreKit error (message contains "already") and treats it as a success with the same "Already Subscribed" alert, instead of showing an error.

---

## Bug 3: No Success Alert on Restore Purchase

**Symptom:** Tapping "Restore Purchase" silently closed the modal with only haptic feedback — no visual confirmation that the restore succeeded.

**Root cause:** `handleRestore()` called `navigation.goBack()` immediately after setting premium status.

**Fix:**
- **`src/modals/StartTrialModal.tsx` — `handleRestore`**: Added `Alert.alert('Purchase Restored', ...)` with an OK button whose `onPress` calls `navigation.goBack()`. User sees the confirmation before the modal closes.

---

## Files Changed

| File | Lines | Change |
|------|-------|--------|
| `src/hooks/useAuth.ts` | 1, 19, 54, 61 | Import `useRef`, store unsubscribe in ref, call on cleanup |
| `src/screens/ParentControlsScreen.tsx` | 63-74 | Confirmation alert + console.warn in catch |
| `src/App.tsx` | 88-91 | Always set subscription status (not just when premium) |
| `src/modals/StartTrialModal.tsx` | 64-89 | Pre-purchase premium check + "already owned" handling |
| `src/modals/StartTrialModal.tsx` | 96-99 | Restore success alert before goBack |

## Verification Checklist

- [ ] **Sign out**: ParentControls → Sign Out → confirmation alert → "Sign Out" → back to MainScreen as guest; existing games still visible and playable
- [ ] **Subscription sync**: Kill app → reopen → ParentControls shows "Premium" for subscribed user (not "Free")
- [ ] **Already-subscribed guard**: If on upgrade screen as premium → Continue → "Already Subscribed" alert → OK → closes
- [ ] **Restore**: Upgrade screen → Restore → "Purchase Restored" alert → OK → modal closes
