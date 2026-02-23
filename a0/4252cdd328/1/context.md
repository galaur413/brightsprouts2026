# Session Context

## User Prompts

### Prompt 1

Implement the following plan:

# Fix: Audio recording — optimistic UI + safe early-release handling

## Context
Commit `018aa05` moved UI state after `await audioRecorder.startRecording()`. This broke the UX: no visual feedback on press because the await takes ~150-500ms. The user presses the mic and nothing happens.

**Goal**: Press down → **immediately** see recording UI (red, pulse, timer) → recorder starts in background → release at any time → recording saved.

## Root cause
`onPre...

### Prompt 2

commit and push this

