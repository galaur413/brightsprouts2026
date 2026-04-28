# My Games Screen Consolidation + Inline Share Management

**Date:** 2026-04-27

## Problem

ParentControls had two adjacent menu items — "Edit My Games" and "My Shared Packs" — that operated on the same conceptual thing (a parent's custom game packs). Every share is 1:1 with a local game (`SharedPack.gameId === CustomGame.id`), so the split forced parents to mentally model two separate objects when there was only one.

Secondary cleanup: "Add Shared Pack" was inconsistent with the new "My Games" naming and was buried below toggles in the Settings menu.

## Changes

### 1. Single `MyGamesScreen` (`src/screens/MyGamesScreen.tsx`)

Replaces both `EditMyGamesScreen` and `ManageSharesScreen`. Each game card surfaces its own share state inline:

- **Imported pack** — "Shared by …" badge + trash only (unchanged behavior).
- **Owned, no active share, complete** — share icon + trash. Tapping share creates a new share via `sharingService.createShare` and opens the native share sheet.
- **Owned, active share** — `SHARING · {code} ▾` pill replaces the "Created …" line. Tap opens an action sheet with **Copy Code / Share Again / Stop Sharing**. Long-press copies the code directly without opening the sheet.

Share map is fetched on focus via `sharingService.listMyShares(uid)` (premium + signed-in only) and mutated in place after create/revoke/delete so the badge appears/disappears immediately.

### 2. `revokeSharesForGame(ownerId, gameId)` (`src/services/firebase/sharingService.ts`)

New exported helper that finds and revokes every non-revoked share for a game. Called from `gameStore.deleteGame` so deleting a local game also kills its share — share state stays tied to the game it came from. Old codes can't be added by new parents after the owner deletes the source.

### 3. `gameStore.deleteGame` auto-revoke (`src/stores/gameStore.ts:369`)

After the existing `syncService.deleteGameFromCloud` call, also fires `sharingService.revokeSharesForGame(userId, gameId).catch(() => {})`. Fire-and-forget; doesn't block the UI.

### 4. Navigation (`src/navigation/MainNavigator.tsx`, `src/navigation/types.ts`)

- Route `EditMyGames` renamed to `MyGames`.
- Route `ManageShares` removed.

### 5. ParentControls menu (`src/screens/ParentControlsScreen.tsx`)

- "Edit My Games" → "My Games".
- "Add Shared Pack" → "Add Shared Game".
- Reordered: My Games is first, Add Shared Game second (right under My Games), Change Language third, Audio Cues toggle fourth.
- "My Shared Packs" menu item and `handleManageShares` handler removed entirely.

### 6. `expo-clipboard` added

Installed via `npx expo install expo-clipboard`. Required for the **Copy Code** action and pill long-press shortcut. Native module — requires a dev-client rebuild (`npx expo run:ios`) to pick up.

### 7. Files deleted

- `src/screens/EditMyGamesScreen.tsx`
- `src/screens/ManageSharesScreen.tsx`

## UX Notes

- "Reactivate stopped shares" is **not** brought forward. Once a share is stopped from the new UI, the user just taps Share again on the card — `createShare` is idempotent for active shares but generates a new code if the prior one is revoked. The dead code stays dead, which matches the user intent of "stop sharing".
- Action sheet uses native `Alert.alert` (no custom modal component) for consistency with existing revoke/delete confirms in the app.
- Long-press on the pill is a power-user shortcut; the explicit "Copy Code" action in the sheet is the discoverable path.
- Free users see the screen unchanged — no share fetch, no badges, share icon still routes to the paywall (`StartTrial` modal).

## Edge Cases

- **Game with revoked + active shares**: `listMyShares` returns all; we filter to `!revokedAt` when building the map. Old revoked shares stay in Firestore but are invisible in the UI.
- **Anonymous / signed-out user**: skip the share fetch (no `user?.uid`), render every card in pre-share state.
- **Race on card refresh**: after create/revoke, mutate the local share map directly (no re-fetch needed). `busyId` state disables both create-share and revoke buttons mid-flight.

## Files Changed

```
M  src/navigation/MainNavigator.tsx
M  src/navigation/types.ts
M  src/screens/ParentControlsScreen.tsx
M  src/services/firebase/sharingService.ts
M  src/stores/gameStore.ts
A  src/screens/MyGamesScreen.tsx
D  src/screens/EditMyGamesScreen.tsx
D  src/screens/ManageSharesScreen.tsx
M  package.json (+expo-clipboard)
M  package-lock.json
```
