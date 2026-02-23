# Session Context

## User Prompts

### Prompt 1

Implement the following plan:

# Fix Audio Recording: Revert to expo-av (proven working)

## Context

Audio recording has been broken for 4+ fix attempts. The symptom: press mic → flashes to 0:00 → immediately resets to idle (while still holding). Every "fix" has added complexity (refs, guards, timing workarounds) but none solved the actual problem.

**Root cause**: The Phase 8 migration replaced `expo-av` (working) with `expo-audio` for recording. The expo-audio recorder API uses a 3-step i...

### Prompt 2

commit and push this, and remind me how to test

