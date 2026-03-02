# Firestore Sync Bug Fixes (2026-03-01)

Three bugs appeared after enabling Firestore real-time sync for authenticated users.

---

## Bug 1: Duplicate Games in My Games List

**Symptom:** Custom games appeared twice in the My Games list after Firestore sync.

**Root cause:** `syncFromFirestore` in `gameStore.ts` did `set({ customGames: games })` — a blind replacement. The game was already in local state from `addGame()`, and when Firestore returned the same game, both versions coexisted.

**Fix (src/stores/gameStore.ts):**
- Changed `syncFromFirestore` from blind replacement to a merge strategy
- Cloud games are matched to local games by `id`
- For matching games: use cloud version but preserve local file URIs (see Bug 2)
- For cloud-only games: add them (synced from another device)
- For local-only games: keep them (not yet uploaded)

---

## Bug 2: Audio Recordings Don't Play (TTS Fallback)

**Symptom:** Custom game audio fell back to TTS even when recordings existed.

**Root cause:** After cloud upload, Firestore sync replaced local file URIs (`file:///...`) with remote HTTPS URLs. When `audioPlayer.playSound()` failed on the remote URL, the catch block silently fell through to TTS.

**Fix (src/stores/gameStore.ts — within syncFromFirestore merge):**
- When merging a cloud game with its local counterpart, preserve local `audioUrl` and `imageUrl` on tiles if the local file URI exists
- Local file URIs are preferred over remote URLs for playback reliability

**Fix (src/screens/GamePlayScreen.tsx):**
- Added `console.warn` in the audio playback catch block so failures are no longer silent
- Logs the failing URI and error for future debugging

---

## Bug 3: Premium Subscription Status Not Restored

**Symptom:** After a new build or re-sign-in, subscription showed as 'free' despite an active StoreKit subscription.

**Root cause:** Race condition on sign-in:
1. `App.tsx` calls `checkCurrentPremiumStatus()` → StoreKit returns 'premium'
2. `useFirestoreSync` subscribes → Firestore listener fires → `syncFromFirestore(profile)` overwrites `subscriptionStatus` with stale 'free' from Firestore

The Firestore sync ran AFTER the IAP check and overwrote the correct status.

**Fix (src/stores/userProfileStore.ts):**
- `syncFromFirestore` no longer syncs `subscriptionStatus` from Firestore
- Subscription status is derived exclusively from StoreKit/IAP (the source of truth)
- Only `displayName` and `selectedLanguage` are synced from Firestore profile

---

## Files Modified

| File | Change |
|------|--------|
| `src/stores/gameStore.ts` | `syncFromFirestore`: merge instead of replace, preserve local file URIs |
| `src/stores/userProfileStore.ts` | `syncFromFirestore`: skip `subscriptionStatus` (StoreKit is source of truth) |
| `src/screens/GamePlayScreen.tsx` | Add `console.warn` in audio playback catch block |

## Verification Steps

1. Build and install on device
2. Sign in as authenticated user
3. My Games — should show exactly ONE copy of each game
4. Play a custom game — should play recorded audio (not TTS) if local files exist
5. Check subscription — should show as premium if StoreKit subscription is active
6. Kill and restart app — all three behaviors should persist
