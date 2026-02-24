# Session Context

## User Prompts

### Prompt 1

Implement the following plan:

# Build Feedback Fixes — 5 Items

## Context
User is reviewing the latest TestFlight build and found 5 issues with the new alphabet/number packs and GamePlayScreen layout.

---

## 1. Alphabet TTS: say "A" not "capital A"

**Problem:** iOS/Android TTS engine reads a single uppercase letter like `"A"` as "capital A". The `ttsService.ts` passes the raw label directly to `Speech.speak()` for alphabet packs.

**Fix:** In `src/services/media/ttsService.ts`, add a lett...

### Prompt 2

can I use "EAS update" to see all the changes?

### Prompt 3

once I run it do I just open the existing app I had previously downlaoded with the QR code or delete and reinstall with the prior QR Code?

### Prompt 4

commit and push these changes

