# Raleway Font Readability + Android Splash Fix

**Date:** 2026-03-06

## Problem

1. **Thin Raleway text on Android** — Every screen used `fontFamily: 'Raleway'` but left `fontWeight` unset, defaulting to `'400'` (Regular). Android's Skia renderer makes Raleway 400 appear noticeably thinner than iOS Core Text, hurting readability.
2. **Low-contrast secondary text** — `textSecondary` was `#636E72` on the cream `#FFF8E1` background, compounding the thin-font issue.
3. **Android splash image too small** — `app.json` Android splash used `resizeMode: "cover"` which cropped the image to a tiny portion on some devices.

## Changes

### 1. Typography base weights (`src/theme/typography.ts`)

Bumped `body`, `caption`, and `small` variants from `'400'` to `'500'` (Medium). This affects all screens using the `<Typography>` component.

### 2. Darker `textSecondary` (`src/theme/colors.ts`)

Changed from `#636E72` to `#4D5559` — a darker grey with better contrast on cream backgrounds. Affects subtitles, labels, disclaimers across every screen.

### 3. Explicit `fontWeight` on all direct `<Text>` styles

Added `fontWeight: '500'` (body text) or `'600'` (titles/buttons) to every text style using `fontFamily: fontFamilies.regular` across 10 files:

| File | Styles updated |
|------|---------------|
| `ParentControlsScreen.tsx` | 15 styles (screenTitle, displayName, guestLabel, planLabel, planBadgeText, upgradeButtonText, alreadyAccountText, manageLinkText, sectionTitle, menuItemText, menuItemValue, signOutText, deleteText, reAuthHint, reAuthButtonText) |
| `AgeVerificationScreen.tsx` | 6 styles (primaryTitle, secondaryTitle, promptText, inputText, keyText, disclaimer) |
| `CreateGameScreen.tsx` | 5 styles (subtitle, promptText, nameInput, errorText, nextButtonText) |
| `GamePlayScreen.tsx` | 1 style (subtitle) |
| `MainScreen.tsx` | 2 styles (subtitle, tooltipText) |
| `EditMyGamesScreen.tsx` | 7 styles (screenTitle, gameName, tileCount, createdDate, emptyTitle, emptyDescription, createButtonText) |
| `EditGameScreen.tsx` | 7 styles (screenTitle, inputLabel, nameInput, errorText, sectionLabel, saveButtonText, cancelButtonText) |
| `AddImageVoiceCueScreen.tsx` | 5 styles (subtitle, promptText, tileCountText, finishedButtonText, uploadOverlayText) |
| `StartTrialModal.tsx` | 5 styles (subtitle, benefitText, planPrice, restoreText, legalText + legalSeparator) |
| `FeedbackModal.tsx` | 7 styles (title, prompt, inputLabel, textInput, successText, errorText, cancelButtonText + submitButtonText) |

### 4. `deleteText` color fix (`ParentControlsScreen.tsx`)

Changed from `colors.textLight` (`#B2BEC3`) to `colors.textSecondary` (`#4D5559`) for better readability.

### 5. Android splash fix (`app.json`)

Changed Android splash `resizeMode` from `"cover"` to `"contain"` so the full splash image (kids + logo + subtitle) displays proportionally.

## Weight convention

- **'500'** (Medium): body text, labels, inputs, descriptions, disclaimers
- **'600'** (SemiBold): screen titles, section headers, button text, badges
- **'700'** (Bold): already existed on plan names and auth buttons in StartTrialModal — unchanged

## Files modified

- `src/theme/typography.ts`
- `src/theme/colors.ts`
- `app.json`
- `src/screens/ParentControlsScreen.tsx`
- `src/screens/AgeVerificationScreen.tsx`
- `src/screens/CreateGameScreen.tsx`
- `src/screens/GamePlayScreen.tsx`
- `src/screens/MainScreen.tsx`
- `src/screens/EditMyGamesScreen.tsx`
- `src/screens/EditGameScreen.tsx`
- `src/screens/AddImageVoiceCueScreen.tsx`
- `src/modals/StartTrialModal.tsx`
- `src/modals/FeedbackModal.tsx`
