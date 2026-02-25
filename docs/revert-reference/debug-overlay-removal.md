# Debug Overlay — Removal Reference

**Status:** TEMPORARY — remove before App Store submission

## Quick Revert (git)

```bash
git revert 7d1b6e8   # removes debug overlay + debugLog wiring
git revert 1430b4f   # removes console.log calls added earlier (optional — harmless in prod)
```

## Manual Removal (if commits have been squashed)

### 1. Delete new files
- `src/utils/debugLog.ts`
- `src/components/ui/DebugOverlay.tsx`

### 2. `src/services/subscription/revenueCatService.ts`
- Remove import: `import { debugLog } from '../../utils/debugLog';`
- Remove `const TAG = '[RC]';`
- Remove all `debugLog.info(...)`, `debugLog.warn(...)`, `debugLog.error(...)` calls
- The `console.log/warn/error` calls inside debugLog also get removed (they're in debugLog.ts)

### 3. `src/modals/StartTrialModal.tsx`
- Remove imports: `import { debugLog } from '../utils/debugLog';` and `import { DebugOverlay } from '../components/ui/DebugOverlay';`
- Remove all `debugLog.info(...)` and `debugLog.warn(...)` calls
- Remove `<DebugOverlay />` from the return JSX
- Remove the wrapping `<View style={{ flex: 1 }}>...</View>` around ScreenContainer (restore original `<ScreenContainer>` as root)

## Files Touched
| File | What was added |
|------|---------------|
| `src/utils/debugLog.ts` | NEW — log store with subscribe pattern |
| `src/components/ui/DebugOverlay.tsx` | NEW — floating collapsible log panel |
| `src/services/subscription/revenueCatService.ts` | debugLog import + calls at init/offerings/purchase/login/logout |
| `src/modals/StartTrialModal.tsx` | debugLog import + DebugOverlay import + calls in handlers + overlay in JSX |
