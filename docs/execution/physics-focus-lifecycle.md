# Physics Focus-Aware Lifecycle Fix

## Problem
When navigating away from MainScreen (to GamePlay, CreateGame, etc.) and back:
1. **Balls frozen/clustered** — Matter.js `enableSleeping: true` puts settled balls to sleep; they stay asleep when the screen regains focus.
2. **rAF loop runs off-screen** — wastes CPU since MainScreen stays mounted in the native stack.
3. **New custom balls ignored** — engine only reinitialized on `containerSize` change, not when `balls` array changes.

## Solution (3 files)

### `src/engine/PhysicsEngine.ts`
- **`wakeAll()`** — iterates all balls, wakes each one, applies a tiny random nudge (`x: ±0.01, y: -0.03`) so gravity re-engages and stacked balls separate naturally.
- **`syncBalls(configs)`** — diffs current engine balls against desired `BallConfig[]`: removes deleted balls, adds new ones — without tearing down the whole engine.

### `src/hooks/usePhysicsEngine.ts`
- New `isFocused: boolean` param.
- Refactored rAF loop into `tick` / `startLoop` / `stopLoop` helpers (stable `useCallback`s).
- **Focus effect** (`useEffect([isFocused])`): pauses engine + rAF when unfocused; resumes + calls `wakeAll()` when re-focused.
- **Ball sync effect** (`useEffect([balls])`): calls `engine.syncBalls(balls)` so new/deleted custom games are reflected without a full engine reinit.
- **AppState effect**: only resumes if the screen is also focused (prevents waking physics while on another screen).

### `src/components/main-screen/PhysicsCanvas.tsx`
- Imports `useIsFocused` from `@react-navigation/native`.
- Passes `isFocused` to `usePhysicsEngine`.

## Verification Scenarios
- MainScreen → GamePlay → back: balls moving naturally, not frozen.
- MainScreen → CreateGame → save → back: new custom ball appears.
- App background → foreground on MainScreen: balls resume.
- App background → foreground on GamePlay → back to MainScreen: balls resume (no double-start).
- Swipe gestures still work normally.
