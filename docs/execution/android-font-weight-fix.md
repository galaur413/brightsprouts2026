# Android Font Weight Fix — Static Raleway Files

**Commit:** `fc8a351`
**Date:** 2026-03-06

## Problem

After adding `fontWeight: '500'`/`'600'`/`'700'` across all screens, the changes looked great on iOS but had no effect on Android. Root cause: Android's Skia renderer ignores `fontWeight` on custom variable fonts — every weight renders as Regular (400). iOS Core Text reads the `wght` axis natively, but Android does not.

## Solution

### 1. Static font files (`assets/fonts/`)

Generated from the variable `Raleway.ttf` using Python fonttools instancer:
- `Raleway-Medium.ttf` — weight 500, ~164KB
- `Raleway-SemiBold.ttf` — weight 600, ~164KB
- `Raleway-Bold.ttf` — weight 700, ~164KB

Registered in `src/App.tsx` `useFonts()`.

### 2. `ralewayStyle()` helper (`src/theme/typography.ts`)

Platform-aware function that returns the correct style object:
- **iOS:** `{ fontFamily: 'Raleway', fontWeight: '600' }` — variable font handles it
- **Android:** `{ fontFamily: 'Raleway-SemiBold' }` — weight baked into font file, no fontWeight needed

### 3. Typography component (`src/components/ui/Typography.tsx`)

Replaced static `fontFamily: 'Raleway'` base style with `ralewayStyle()` call based on variant weight.

### 4. All screen StyleSheets

Mechanical replacement across 11 files — every `fontFamily: fontFamilies.regular` + `fontWeight: 'X'` pair replaced with `...ralewayStyle('X')` spread:

| File | Styles changed |
|------|---------------|
| ParentControlsScreen | 15 |
| StartTrialModal | 10 |
| FeedbackModal | 8 |
| EditMyGamesScreen | 7 |
| EditGameScreen | 7 |
| AgeVerificationScreen | 6 |
| CreateGameScreen | 5 |
| AddImageVoiceCueScreen | 5 |
| MainScreen | 2 |
| GamePlayScreen | 1 |
| VolumeWarningBanner | 1 |

## Not changed

- `ConfirmationModal` and `LanguageSelectionModal` — use `fontFamilies.regular` without `fontWeight` (render at default 400, no fix needed)
- `appleButtonText` and `googleG` in StartTrialModal — use system/inline font with `fontWeight` but no `fontFamilies.regular` (correctly left alone)

## Verification

- `npx tsc --noEmit` — passes clean
- iOS: no visual regression (variable font still handles all weights)
- Android: weight 500/600/700 now visually distinct via separate font files
