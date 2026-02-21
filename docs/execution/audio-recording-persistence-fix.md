# Audio Recording Persistence Fix

## Problem

Custom game audio recordings broke after app restarts on some devices.
Users heard the TTS fallback ("Where is the {label}?") instead of their
recorded voice cue, or heard it at a noticeably quieter volume than expected.

### Root Cause

`expo-av`'s `Audio.Recording` writes files to the OS **temp directory**
(e.g. `file:///var/mobile/.../tmp/recording-xxx.aac` on iOS). The game
creation flow saved this temp URI string into `gameStore` (persisted via
AsyncStorage), but the underlying file was subject to cleanup by the OS:

- iOS clears temp files on app restart, low-storage conditions, and updates
- Android clears temp files similarly during cache eviction

When the temp file was deleted, `audioPlayer.playSound()` threw an error,
which was silently caught, and the code fell through to system TTS
(`expo-speech`) saying "Where is the {label}?" — a much quieter, robotic
voice compared to the parent's recording.

### Affected Path

```
AudioRecordButton → audioRecorder.stopRecording()
  → returns temp URI
  → stored in gameCreationStore.tiles[].audioUri
  → saved to gameStore.customGames[].tiles[].audioUrl via toCustomGame()
  → persisted to AsyncStorage
  → [OS deletes temp file]
  → GamePlayScreen.playPrompt() → audioPlayer.playSound(stale URI) → THROWS
  → falls through to ttsService.speak() → "Where is the {label}?"
```

## Fix

**File:** `src/services/media/audioRecorder.ts`

After `expo-av` finishes recording, the temp file is now **copied to a
permanent location** in the app's Documents directory before the URI is
returned. Documents directory persists across app restarts on both iOS and
Android.

### Changes

1. Added `expo-file-system` import
2. Defined `RECORDINGS_DIR` as `{documentDirectory}recordings/`
3. Added `ensureRecordingsDir()` — creates the directory on first use
4. Added `copyToPermanentStorage(tempUri)` — copies the temp file to
   `recordings/recording-{timestamp}-{random}.aac`
5. `stopRecording()` now returns the permanent URI instead of the temp URI

### Impact

- **New recordings:** Permanently stored, survive app restarts
- **Existing games with stale temp URIs:** Still fall back to TTS (the
  original files are already gone). Users need to re-record audio for
  affected games.
- **Storage:** Each recording is ~50-150KB (3s AAC @ 128kbps). Negligible
  even with dozens of custom games.

## Notes

- `expo-file-system` was already a project dependency (v19.0.21)
- No changes needed to `audioPlayer.ts`, `gameCreationStore.ts`, or
  `GamePlayScreen.tsx` — they all handle the URI as an opaque string
- Image URIs from `expo-image-picker` use a similar temp path pattern and
  may need the same treatment in the future (tracked separately)
