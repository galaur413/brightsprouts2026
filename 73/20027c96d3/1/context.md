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

### Prompt 4

push it

### Prompt 5

I'm testing a "profile preview" build and I went to upgrade to a premium plan it didn't work. It froze so I cosed out the trial upgrade screen, when I went back to tap continue then it says. "Not Available Subscription packages are loading. Please try again. Ok"

### Prompt 6

[Image: source: /Users/garrett/Downloads/Screenshot 2026-02-24 at 6.53.22 PM.png]

### Prompt 7

commit and push this

