# Free Premium via Firestore Promo Codes

**Date:** 2026-04-27

## Why

We want to give away free premium accounts to friends, family, early supporters, and influencers. Apple's offer-code system caps free trials at ~1 year per code, Android forces users out of the app to redeem in Play Store, and the two platforms feel different. A custom Firestore-backed code system gives identical UX iOS + Android, no platform fee, no quarterly limit, and we control duration (currently lifetime).

Apple and Google both allow this pattern as long as codes are given away free (the rule is about avoiding fees on **paid** transactions). We never sell codes or mention pricing in the app. App Store reviewer note when first submitted: "The 'Redeem Code' screen lets users enter free promotional codes we distribute to early supporters. Codes are free, given away by us, and cannot be purchased."

## Architecture

### Firestore data model

**`promoCodes/{code}`** — doc IDs are the codes themselves (uppercase alphanumeric, 6–16 chars):
```ts
{
  code: string,              // matches doc ID
  maxRedemptions: number,    // 1 for personal gifts, N for influencer codes
  redemptionsCount: number,  // ratchets up; rules block exceeding maxRedemptions
  redeemedBy: string[],      // user UIDs (prevents double-redeem)
  status: 'active' | 'disabled',
  notes: string,             // private; e.g. "Lauring family"
  createdAt: Timestamp,
}
```

**`users/{uid}`** — extended `UserProfile` with one new field:
```ts
premiumViaCode?: boolean
```

### Atomicity (the critical part)

Both the client transaction and the Firestore rules enforce the same invariants. The client `runTransaction` in `promoCodeService.redeemCode` reads the code doc, validates `status === 'active'`, `redemptionsCount < maxRedemptions`, and `!redeemedBy.includes(uid)`, then writes:
- `promoCodes/{code}`: `redemptionsCount + 1`, `redeemedBy` with the uid appended
- `users/{uid}`: `subscriptionStatus: 'premium'`, `premiumViaCode: true`

Both writes happen atomically in one Firestore transaction. The matching `firestore.rules` block re-checks every invariant server-side so a manipulated client cannot grant itself premium without consuming a real code slot.

### Reinstall safety

`userProfileStore.syncFromFirestore` historically does **not** overwrite `subscriptionStatus` because StoreKit/IAP is the source of truth for paid subs. This was a problem for code-granted premium — sign in on a new device, Firestore says premium, but local store stays on `free`. The narrow exception added in this feature: if `profile.premiumViaCode === true`, also set `subscriptionStatus: 'premium'` locally. This is what makes code-granted premium survive a reinstall.

## Files

**Added**
- `src/services/firebase/promoCodeService.ts` — `redeemCode(rawCode, userId)` runs the Firestore transaction with typed errors (`invalid` / `used-up` / `already-redeemed` / `disabled` / `unknown`) and a `messageForError` helper.
- `src/modals/RedeemCodeModal.tsx` — branded modal with two states: sign-in panel for anonymous users (Apple on iOS, Google on Android), redeem panel for authed users (idle / loading / success-with-checkmark / error).

**Modified**
- `firebase/firestore.rules` — added `promoCodes/{code}` rules. `get` allowed for any authed user; `list` denied (never enumerate); `update` allowed only when the requester appends their own UID and increments `redemptionsCount` by exactly 1, with `status === 'active'` and `redemptionsCount < maxRedemptions` and uid not already in `redeemedBy`. `create`/`delete` denied — admin via Firebase Console (or scripts using firebase-admin) only.
- `src/types/user.ts` — `UserProfile.premiumViaCode?: boolean`.
- `src/services/firebase/firestoreService.ts` — `updateUserProfile` accepts `premiumViaCode` in its allowed-fields union; `docToUserProfile` reads it (defaulting to `false`).
- `src/stores/userProfileStore.ts` — adds `premiumViaCode` field + `setPremiumViaCode` setter; `syncFromFirestore` restores premium when `premiumViaCode === true`.
- `src/navigation/types.ts` — `RedeemCode: undefined` added to `RootStackParamList`.
- `src/navigation/RootNavigator.tsx` — `RedeemCode` registered in the modal stack group.
- `src/modals/StartTrialModal.tsx` — "HAVE A CODE?" link added above Restore Purchase.
- `src/screens/ParentControlsScreen.tsx` — "Redeem Code" menu item between "Add Shared Game" and "Change Language".

## Admin operations

The actual Firebase project is `brightsprouts-57178`. The aliases in `firebase/.firebaserc` (`brightsprouts-dev`, `brightsprouts-staging`, `brightsprouts-prod`) point at projects that don't exist — when deploying or scripting, pass `--project brightsprouts-57178` explicitly until the aliases are fixed.

### Deploy rules
```bash
firebase deploy --only firestore:rules --project brightsprouts-57178
```
(Run from the repo root or `firebase/`.)

### Create a promo code

**Option 1 — Firebase Console.** Firestore → `promoCodes` collection → Add document. Doc ID = the code. Required fields:
- `code` (string)
- `maxRedemptions` (number)
- `redemptionsCount` (number) = 0
- `redeemedBy` (array) = empty
- `status` (string) = `active`
- `notes` (string)
- `createdAt` (timestamp) = now

**Option 2 — one-off Node script** using `firebase-admin` (the SDK is already installed in `firebase/functions/node_modules`). Requires `gcloud auth application-default login` once on the machine, then:
```bash
cd firebase/functions
node -e "
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'brightsprouts-57178' });
const db = admin.firestore();
db.collection('promoCodes').doc('CODENAME').set({
  code: 'CODENAME',
  maxRedemptions: 10,
  redemptionsCount: 0,
  redeemedBy: [],
  status: 'active',
  notes: 'description',
  createdAt: admin.firestore.FieldValue.serverTimestamp(),
}).then(() => process.exit(0));
"
```

### Disable a code mid-life
Change `status` to `disabled` in the Console. Existing redeemers keep their premium; new attempts fail with "This code is no longer active."

### Audit redemptions
Open `promoCodes/{code}` in the Console — `redemptionsCount` and the `redeemedBy` array show usage. Cross-reference UIDs against `users/{uid}` to see who used what.

## UX paths

**Entry points:**
1. Unlock Premium paywall (`StartTrialModal`) — "HAVE A CODE?" link above Restore Purchase. Discoverable at the moment of conversion.
2. Parent Controls menu — "Redeem Code" item between "Add Shared Game" and "Change Language". Findable later in settings.

**Flow:**
1. Tap entry point → modal opens.
2. If anonymous: sign-in panel (Apple on iOS, Google on Android, mirrors `StartTrialModal`'s pattern).
3. Once authed: code input field (autoCapitalize=characters, max 16 chars).
4. Tap REDEEM → loading spinner.
5. Success: green checkmark + "Premium unlocked!" → auto-dismiss after 1.5s.
6. Error: red message under the input ("We couldn't find that code", "You've already redeemed this code", "This code has been used up", "This code is no longer active"). Input clears on next keystroke.

## Edge cases

- **Game with revoked + active shares**: `listMyShares` returns all; we filter to `!revokedAt`. (Not in this feature, but adjacent.)
- **User with both code-granted premium AND a paid IAP**: `premiumViaCode: true` and StoreKit sub both true. If they cancel the IAP, code-granted premium remains. Acceptable.
- **Code at limit**: rule blocks via `redemptionsCount < maxRedemptions`.
- **Disabled code**: rule blocks via `status == 'active'`.
- **Reinstall on same/different device**: sign-in → Firestore sync → `syncFromFirestore` sees `premiumViaCode === true` → restores `subscriptionStatus = 'premium'` locally.
- **Free user upgrades while modal is open**: not handled (rare); modal will show a stale "have a code?" path. Non-blocker.

## Active codes (as of 2026-04-27)

- `LAURING10` — `maxRedemptions: 10`, for Lauring family early supporters.

(Future codes: track new ones here or query `promoCodes` collection in Firebase Console.)
