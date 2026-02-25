# Session Context

## User Prompts

### Prompt 1

Implement the following plan:

# Fix: Alphabet "A" TTS sounds like "I"

## Context
In the free alphabet-basic pack (A, B, C, D), the letter "A" voice cue sounds like "I"/"eye" instead of "ay". There are no bundled audio files for alphabet packs — the system TTS fallback is always used. The `letterPhonetics` map passes `'ay'` to iOS `Speech.speak()`, but the TTS engine mispronounces that string.

## Root Cause
`src/services/media/ttsService.ts` line 50: `A: 'ay'`

iOS TTS reads the string `"ay"...

### Prompt 2

document the changes so we can reference this later

### Prompt 3

commit this

