# Volume Warning Banner — GamePlayScreen

**Status**: IMPLEMENTED (2026-03-01)

## Feature

Persistent warning banner on GamePlayScreen when system volume is too low.
Audio cues are the core gameplay mechanic — the child must hear the spoken word to know which tile to tap.

## Behavior

1. On mount, checks system volume via `react-native-volume-manager` (`VolumeManager.getVolume()`)
2. If volume < 0.2 (20%), shows the peach banner with fade-in animation (400ms)
3. Subscribes to `VolumeManager.addVolumeListener()` for real-time volume changes
4. Banner **persists** until the user raises volume >= 0.2 — no auto-dismiss timer
5. While banner is visible, tile interaction is **blocked** (`pointerEvents='none'` + `disabled` on GameGrid)
6. Once volume rises above threshold, banner fades out (400ms)
7. After fade-out completes, replays the current audio prompt so the child hears what they missed
8. If volume drops again during gameplay, banner re-appears

## Graceful Fallback

`react-native-volume-manager` is a native module — not available in Expo Go. All calls are wrapped in try/catch:
- If `getVolume()` throws → banner never shows, game plays normally
- If `addVolumeListener()` throws → no subscription, no crash
- Matches the existing pattern used for `react-native-iap` (lazy `require()` + try/catch)

## Design

- Background: `#F5CDA7` (peach pastel)
- Font: `fontFamilies.regular` (Raleway), 16px, fontWeight 600
- Text color: `#7A6F5A`
- Speaker icon (custom SVG `volume` added to `Icon.tsx`) + "TURN UP YOUR VOLUME!"
- `borderRadius: 16`, subtle shadow
- Centered over the game area (absolute positioned)

## Files Modified

| File | Change |
|------|--------|
| `src/components/game/VolumeWarningBanner.tsx` | Created — self-contained banner component |
| `src/screens/GamePlayScreen.tsx` | Import banner, add `volumeLow` state, render + disable grid |
| `src/components/ui/Icon.tsx` | Added `'volume'` icon type with speaker SVG path |
| `package.json` | Added `react-native-volume-manager` dependency |

## Component API

```tsx
<VolumeWarningBanner
  onDismiss={() => playPrompt(targetOrder[currentTargetIdx])}
  onVisibilityChange={setVolumeLow}
/>
```

| Prop | Type | Description |
|------|------|-------------|
| `onDismiss` | `() => void` | Called after fade-out — triggers audio prompt replay |
| `onVisibilityChange` | `(visible: boolean) => void` | Reports banner visibility so parent can disable game interaction |

## Constants

- `VOLUME_THRESHOLD = 0.2` (20%)
- `FADE_DURATION = 400` (ms)
