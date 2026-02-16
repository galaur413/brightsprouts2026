# Volume Warning Banner — Phase 8 (Dev Client)

**Status**: Documented, deferred to Phase 8 (Native Migration)
**Reason**: Requires `react-native-volume-manager` native module (not available in Expo Go)

## Feature

Show a styled warning banner on the GamePlayScreen when system volume is low or muted.
Audio cues are the core gameplay mechanic — the child must hear the word to know which tile to tap.

## Behavior

1. When GamePlayScreen mounts, check system volume via `react-native-volume-manager`
2. If volume < 0.2 (20%) or muted, show the banner
3. Banner auto-dismisses after 4 seconds with a fade animation
4. Styled with the app's design system: `SuperbusyActivity-Regular` font, all caps, pastel colors

## Implementation Plan

### 1. Install dependency
```bash
npm install react-native-volume-manager --legacy-peer-deps
```

### 2. Create `src/components/game/VolumeWarningBanner.tsx`
- `getSystemVolume()` — calls `VolumeManager.getVolume()`, returns `number | null`
- Fade-in on mount if volume is low, auto-fade-out after 4 seconds
- Positioned absolutely over the prompt area (below header, above grid)
- Design:
  - Background: `#F5CDA7` (peach pastel)
  - Font: `fontFamilies.title` (SuperbusyActivity-Regular), 20px, all caps
  - Text color: `#7A6F5A`
  - Speaker icon + "TURN UP YOUR VOLUME"
  - Rounded corners (`borderRadius.lg`), subtle shadow

### 3. Add to GamePlayScreen
- Import `VolumeWarningBanner`
- Place inside `ScreenContainer`, positioned over the prompt area
- Only renders when volume is detected as low

### 4. Volume threshold
- `VOLUME_THRESHOLD = 0.2` (show banner if volume < 20%)
- `DISPLAY_DURATION = 4000` (4 seconds visible)
- `FADE_DURATION = 400` (fade in/out animation)

## Files to Create/Modify

| File | Action |
|------|--------|
| `src/components/game/VolumeWarningBanner.tsx` | Create |
| `src/screens/GamePlayScreen.tsx` | Import + render banner |
| `package.json` | Add `react-native-volume-manager` |
