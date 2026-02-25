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

### Prompt 8

commit the other two uncommitted files too

### Prompt 9

do I need to do testflight or a preview version build to test with revenuecat?

### Prompt 10

yes, I'll have it build a preview

### Prompt 11

I am still having issues with the purchase flow

### Prompt 12

the purchase button is just stuck with a loader

### Prompt 13

commit and push, also document these changes so we can revert or reference back later to understand how we are troubleshooting. Should we do additional research before we completely rely on this fix?

### Prompt 14

[Request interrupted by user for tool use]

