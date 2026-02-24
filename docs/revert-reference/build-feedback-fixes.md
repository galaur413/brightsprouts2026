# Build Feedback Fixes — Revert Reference

**Date:** 2026-02-24
**Context:** TestFlight build review — 5 issues with new alphabet/number packs and GamePlayScreen layout.

---

## 1. Alphabet TTS Phonetics

**File:** `src/services/media/ttsService.ts`
**Change:** Added `letterPhonetics` map and `alphabetPacks` set. When pack is an alphabet pack, TTS receives phonetic spelling (e.g. `"ay"` instead of `"A"`) to prevent iOS/Android saying "capital A".
**Revert:** Remove the `alphabetPacks` set, `letterPhonetics` map, and `isAlphabet` variable. Restore line 46 to: `? label`

---

## 2. Icon Size Reduction

**File:** `scripts/process-new-packs.ts` (line 168)
**Change:** `targetH` from `160` to `110` in `processIcon()`. Makes new pack icons visually match original pack icon sizes.
**Revert:** Change `targetH = 110` back to `targetH = 160`, then re-run `npx tsx scripts/process-new-packs.ts`

---

## 3. Numbers 1-4 Ball Color

**File:** `scripts/process-new-packs.ts` (line 113)
**Change:** `numbers-basic` icon `circleColor` from `'#F9E07F'` (yellow) to `'#A8D4E6'` (pastel blue).
**Revert:** Change `'#A8D4E6'` back to `'#F9E07F'`, then re-run `npx tsx scripts/process-new-packs.ts`

---

## 4. GamePlayScreen Vertical Centering

**Files:** `src/screens/GamePlayScreen.tsx`, `src/components/game/GameGrid.tsx`

### GamePlayScreen.tsx
**Change:** Wrapped `promptContainer` + `gridContainer` in a new `gameArea` View with `flex: 1, justifyContent: 'center', alignItems: 'center'`. Added `gameArea` style to StyleSheet.
**Revert:** Remove the `<View style={styles.gameArea}>...</View>` wrapper around prompt+grid. Remove `gameArea` from styles.

### GameGrid.tsx
**Change:** `TOP_RESERVED` from `400` to `300`.
**Revert:** Change `TOP_RESERVED = 300` back to `TOP_RESERVED = 400`

---

## 5. Transparent Background Alphabet Icons

**Source:** `/Users/garrett/Desktop/BrightSprouts Fonts/Alphabet/ChatGPT Font/TransparentBackground/{A,E,M,S}_transparent.png`
**Destination:** Copied over originals at `/Users/garrett/Desktop/BrightSprouts Fonts/Alphabet/ChatGPT Font/{A,E,M,S}.png`
**Effect:** Regenerated icons have clean transparent backgrounds on pastel circles.
**Revert:** Restore original `{A,E,M,S}.png` from git or backup, then re-run `npx tsx scripts/process-new-packs.ts`

---

## Regenerated Assets

All 6 icon PNGs in `assets/game-packs/icons/` were regenerated:
- `number_1_icon.png` — now pastel blue (#A8D4E6), smaller character
- `number_5_icon.png` — smaller character
- `letter_a_icon.png` — transparent bg source, smaller character
- `letter_e_icon.png` — transparent bg source, smaller character
- `letter_m_icon.png` — transparent bg source, smaller character
- `letter_s_icon.png` — transparent bg source, smaller character

All 44 tile WebPs were also regenerated (no visual change expected — tiles use `processTile()` not `processIcon()`).
