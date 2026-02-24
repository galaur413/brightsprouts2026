# Session Context

## User Prompts

### Prompt 1

Implement the following plan:

# Fix Loading Screen Hang on iOS Dev Build

## Context
The app is stuck on the LoadingScreen (kids picture + "BRIGHT SPROUTS" + spinner) because `isLoading` in `authStore` never becomes `false`. Investigation found two bugs causing this:

**Bug 1 (most likely crash):** In `App.tsx` line 64, `startRevenueCatListener()` calls `Purchases.addCustomerInfoUpdateListener()` immediately — but `revenueCatService.initialize()` on line 51 is **async** and skips `Purchases.c...

### Prompt 2

commit this

