# Volume Warning Banner — Phase 8 (Dev Client)

**Status**: Documented, deferred to Phase 8 (Native Migration)
**Reason**: Requires `react-native-volume-manager` native module (not available in Expo Go)

## Feature

Show a styled warning banner on the GamePlayScreen when system volume is low or muted.
Audio cues are the core gameplay mechanic — the child must hear the word to know which tile to tap.

## Behavior

1. When GamePlayScreen mounts, check system volume via `react-native-volume-manager`
2. If volume < 0.2 (20%) or muted, show the banner
3. Subscribe to volume changes using `VolumeManager.addVolumeListener()`
4. Banner **persists** until the user raises volume above the threshold
5. Once volume rises above 0.2, fade out the banner
6. After banner dismisses, **replay the current audio cue** so the child hears the prompt they missed
7. Styled with the app's design system: `SuperbusyActivity-Regular` font, all caps, pastel colors

## Implementation Plan

### 1. Install dependency
```bash
npm install react-native-volume-manager --legacy-peer-deps
```

### 2. Create `src/components/game/VolumeWarningBanner.tsx`
- `getSystemVolume()` — calls `VolumeManager.getVolume()`, returns `number | null`
- `VolumeManager.addVolumeListener()` — subscribe to real-time volume changes
- Banner **stays visible** as long as volume is below threshold
- Fade-out only when listener detects volume >= threshold
- Calls `onDismiss` callback when fading out (used to replay audio cue)
- Positioned absolutely over the prompt area (below header, above grid)
- Clean up listener on unmount
- Design:
  - Background: `#F5CDA7` (peach pastel)
  - Font: `fontFamilies.title` (SuperbusyActivity-Regular), 20px, all caps
  - Text color: `#7A6F5A`
  - Speaker icon + "TURN UP YOUR VOLUME"
  - Rounded corners (`borderRadius.lg`), subtle shadow

### 3. Add to GamePlayScreen
- Import `VolumeWarningBanner`
- Place inside `ScreenContainer`, positioned over the prompt area
- Pass `onDismiss` callback that replays the current audio cue:
  ```tsx
  <VolumeWarningBanner
    onDismiss={() => {
      // Replay audio cue for the current target tile
      if (targetOrder.length > 0 && currentTargetIdx < targetOrder.length) {
        playPrompt(targetOrder[currentTargetIdx]);
      }
    }}
  />
  ```
- Banner renders only when volume is detected as low
- Game interaction should be blocked (disabled) while banner is visible

### 4. Volume threshold & timing
- `VOLUME_THRESHOLD = 0.2` (show banner if volume < 20%)
- Banner persists until volume >= threshold (no auto-dismiss timer)
- `FADE_DURATION = 400` (fade in/out animation)
- Audio cue replays after fade-out completes

## Files to Create/Modify

| File | Action |
|------|--------|
| `src/components/game/VolumeWarningBanner.tsx` | Create |
| `src/screens/GamePlayScreen.tsx` | Import + render banner |
| `package.json` | Add `react-native-volume-manager` |
