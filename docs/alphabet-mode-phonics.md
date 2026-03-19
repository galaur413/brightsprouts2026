# Alphabet Packs + Letter Names / Phonics Mode

**Date:** 2026-03-18
**Commit:** (see git log for commit hash)

## Summary

Re-added 4 alphabet game packs and added a parent-controlled toggle between
"Letter Names" (A = "ay") and "Letter Sounds / Phonics" (A = "ah. ah" — sound
repeated twice). English only. Setting synced to Firebase for premium users.

## What Changed

### Files Modified

| File | Change |
|------|--------|
| `src/types/user.ts` | Added `AlphabetMode` type (`'names' \| 'phonics'`), optional field on `UserProfile` |
| `src/types/index.ts` | Exported `AlphabetMode` |
| `src/stores/userProfileStore.ts` | Added `alphabetMode` state, `setAlphabetMode` action, Firestore sync |
| `src/services/firebase/firestoreService.ts` | Added `alphabetMode` to updateUserProfile type and docToUserProfile helper |
| `src/stores/gameStore.ts` | Restored 4 alphabet pack definitions in `bundledPacksData` |
| `src/screens/MainScreen.tsx` | Restored alphabet pack IDs in `SCALED_ICON_PACKS` and `PACK_ICON_MAP` |
| `src/services/media/ttsService.ts` | Added `letterPhonics` map, `alphabetMode` param, mode-aware TTS branching, slower rate for phonics |
| `src/screens/GamePlayScreen.tsx` | Pass `alphabetMode` from store to `ttsService.speak()` |
| `src/screens/ParentControlsScreen.tsx` | Added "Alphabet Sounds" toggle row (visible only when language = English) |

### Files Created

| File | Purpose |
|------|---------|
| `docs/alphabet-mode-phonics.md` | This document |

## Alphabet Packs Restored

| Pack ID | Name | Premium | Tiles |
|---------|------|---------|-------|
| `alphabet-basic` | ABCs A–D | Free | A, B, C, D |
| `alphabet-a-i` | ABCs A–I | Premium | A–I (9 tiles) |
| `alphabet-j-r` | ABCs J–R | Premium | J–R (9 tiles) |
| `alphabet-s-z` | ABCs S–Z | Premium | S–Z + A (9 tiles) |

All packs use `supportedLanguages: ['en']` (English only).

## Alphabet Mode Setting

- **Default:** Letter Names (A = "ay", B = "bee", etc.)
- **Phonics:** Letter sounds repeated twice with pause (A = "ah. ah", B = "buh. buh")
- **Storage:** Zustand (AsyncStorage) locally + synced to Firestore `users/{uid}.alphabetMode`
- **UI:** Toggle row in ParentControls, only visible when `selectedLanguage === 'en'`
- **TTS rate:** 0.75 for phonics (vs 0.85 for letter names) — slower for clarity

## Phonics Map

```
A: ah    B: buh    C: kuh    D: duh    E: eh
F: fff   G: guh    H: huh    I: ih     J: juh
K: kuh   L: lll    M: mmm    N: nnn    O: aw
P: puh   Q: kwuh   R: rrr    S: sss    T: tuh
U: uh    V: vvv    W: wuh    X: ks     Y: yuh    Z: zzz
```

Each sound is spoken twice with a period separator for a TTS pause: `"ah. ah"`

## How to Revert

To fully revert this feature:

1. **Remove alphabet packs from gameStore:** Delete the 4 pack objects from `bundledPacksData` in `src/stores/gameStore.ts` (IDs: `alphabet-basic`, `alphabet-a-i`, `alphabet-j-r`, `alphabet-s-z`)
2. **Remove icon mappings from MainScreen:** Delete the 4 entries from `SCALED_ICON_PACKS` and `PACK_ICON_MAP` in `src/screens/MainScreen.tsx`
3. **Revert ttsService:** Remove `letterPhonics` map, `alphabetMode` parameter, `phoneticsMap` variable, and phonics rate logic in `src/services/media/ttsService.ts`
4. **Revert GamePlayScreen:** Remove `alphabetMode` selector and 6th arg from `ttsService.speak()` call in `src/screens/GamePlayScreen.tsx`
5. **Revert ParentControlsScreen:** Remove `alphabetMode`/`setAlphabetMode` selectors, `handleToggleAlphabetMode`, the conditional UI block, and `abcIcon` style
6. **Revert userProfileStore:** Remove `alphabetMode` from interface, initialState, `setAlphabetMode` action, and `syncFromFirestore`
7. **Revert firestoreService:** Remove `alphabetMode` from `updateUserProfile` type and `docToUserProfile`
8. **Revert types:** Remove `AlphabetMode` from `user.ts` and `index.ts`

Note: Firestore documents with `alphabetMode` field will remain but are harmless (the field is optional and ignored if not consumed).

## Testing Checklist

- [ ] Alphabet balls visible on MainScreen (1 free, 3 premium with locks)
- [ ] Tap alphabet ball → game plays with letter name TTS by default
- [ ] ParentControls → "Alphabet Sounds" row visible when language is English
- [ ] Toggle to Phonics → alphabet games say sounds twice ("ah. ah" for A)
- [ ] Toggle back → returns to letter names
- [ ] Switch language to non-English → row disappears; switch back → setting preserved
- [ ] Sign in → setting syncs to Firestore
- [ ] Phonics TTS sounds correct on device (may need phonetic spelling adjustments)
