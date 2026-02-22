# BrightSprouts - Implementation Plan

## 1. Implementation Strategy

### Key Constraint: Expo Go First, Dev Client Later

- **Phases 0-7**: Must work in Expo Go (no native modules) for fast UI iteration
  - Use Firebase JS SDK (`firebase` package) instead of `@react-native-firebase/*`
  - Email-only auth (no social auth SDKs yet)
  - Mock IAP/subscriptions (no RevenueCat yet)
  - All Expo SDK packages (expo-av, expo-speech, expo-image, matter-js) work in Expo Go
- **Phases 8-10**: Switch to Expo Dev Client for native modules
  - `@react-native-firebase/*`, social auth, RevenueCat, push notifications

### Docker Development Environment

- Full dev container: Node.js 20 + Expo CLI + Firebase emulators
- `docker compose up` starts everything
- No local Node/Firebase setup needed
- Reproducible across all developer machines

---

## 2. Dependency Graph

```
Phase 0 (Docker + Project Init)
   |
Phase 1 (Design System + Theme)
   |
   +----------+----------+
   |                     |
Phase 2                Phase 6
(Nav + Screen Shells)  (Backend: Firestore + Cloud Functions)
   |                     |        ← PARALLEL TRACK
Phase 3                  |
(Auth + State)           |
   |                     |
Phase 4                  |
(Physics Engine)         |
   |                     |
Phase 5                  |
(Content Creation)       |
   |                     |
   +----------+----------+
              |
Phase 7 (Frontend ↔ Backend Integration)  ← JOIN POINT
   |
Phase 7.5 (Media Persistence + Image Optimization)
   |
Phase 8 (Native Migration + Cloud Sync: Dev Client + Social Auth + RevenueCat)
   |
Phase 9 (Subscriptions + Parental Controls wiring)
   |
Phase 10 (Polish, Accessibility, Performance)
```

**Critical path**: 0 → 1 → 2 → 3 → 4 → 5 → 7 → 7.5 → 8 → 9 → 10
**Parallel track**: Phase 6 runs alongside Phases 2-5
**Expo Go window**: Phases 0-7 (fast UI iteration)
**Dev Client window**: Phases 8-10 (native features)

---

## 3. Phase Details

### Phase 0: Docker + Expo Project Scaffold

| | |
|---|---|
| **Agent** | coder |
| **Size** | S |
| **Expo Go** | Yes |
| **Dependencies** | None |

**Goal**: Reproducible Docker dev environment + initialized Expo TypeScript project

**Deliverables**:
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`
- `app.json`, `package.json`, `tsconfig.json`, `babel.config.js`
- `.eslintrc.js`, `.prettierrc`, `jest.config.js`
- `src/App.tsx` (minimal entry)
- `.env.example` (Firebase config template)

**Dependencies to install** (Expo Go-compatible only):
- `firebase` (JS SDK), `zustand`, `@react-navigation/native`, `@react-navigation/native-stack`
- `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`
- `expo-av`, `expo-speech`, `expo-image`, `expo-image-picker`, `expo-image-manipulator`
- `expo-font`, `expo-splash-screen`, `expo-haptics`, `matter-js`
- Do NOT install: `@react-native-firebase/*`, `react-native-purchases`, social auth SDKs

**Acceptance Criteria**:
- [ ] `docker compose up` starts successfully
- [ ] `npx expo start` launches Metro bundler
- [ ] App loads in Expo Go on iOS/Android
- [ ] `npm test` passes
- [ ] TypeScript compiles without errors

---

### Phase 1: Design System + Shared Components

| | |
|---|---|
| **Agent** | mobile-dev |
| **Size** | M |
| **Expo Go** | Yes |
| **Dependencies** | Phase 0 |

**Goal**: Complete visual foundation (colors, typography, spacing) + reusable UI components

**Deliverables**:
- `src/theme/` — colors.ts, typography.ts, spacing.ts, shadows.ts, index.ts
- `src/components/ui/` — Button, Card, TextInput, Typography, Avatar, Modal, LoadingSpinner, Icon, SafeAreaWrapper
- `src/components/layout/` — ScreenContainer, Header
- `src/screens/DevComponentShowcase.tsx` — visual gallery of all components
- Tests for Button, TextInput, Typography

**Design Notes**:
- Warm pastels: cream bg #FAF8F5, soft pink, yellow, teal, green, light blue
- Playful hand-drawn font (e.g., BubblegumSans)
- Large touch targets: min 48x48
- Rounded corners everywhere
- Use `Pressable` not `TouchableOpacity`
- Use `expo-image` for all images

**Acceptance Criteria**:
- [ ] DevComponentShowcase screen renders all components
- [ ] All components display correctly in Expo Go
- [ ] Theme values are consistent across all components
- [ ] Component tests pass

---

### Phase 2: Navigation + All Screen Shells

| | |
|---|---|
| **Agent** | mobile-dev |
| **Size** | M |
| **Expo Go** | Yes |
| **Dependencies** | Phase 1 |
| **Parallel with** | Phase 6 |

**Goal**: Complete navigation graph + placeholder shells for all 11 screens and 5 modals

**Deliverables**:
- `src/navigation/` — RootNavigator, AuthNavigator, MainNavigator, types.ts
- `src/screens/` — All 11 screens as shells (screen name + "Next" button)
- `src/components/modals/` — All 5 modals as shells
- Fully typed navigation params (no `any` types)

**Navigation Flow**:
- LoadingScreen → SignUp/LogIn → MainScreen
- MainScreen → (tap ball) → GamePlayScreen → Celebration → MainScreen
- MainScreen bottom-left → AgeVerification → CreateGame → AddImageVoiceCue
- MainScreen bottom-right → AgeVerification → ParentControls
- ParentControls → EditMyGames → EditGame

**Acceptance Criteria**:
- [ ] Entire app flow tappable end-to-end
- [ ] All modals open and dismiss correctly
- [ ] Back navigation works on every screen
- [ ] No `any` types in navigation
- [ ] Deep link structure is valid

---

### Phase 3: Authentication + Zustand State

| | |
|---|---|
| **Agent** | coder |
| **Size** | M |
| **Expo Go** | Yes |
| **Dependencies** | Phase 2 |
| **Parallel with** | Phase 6 |

**Goal**: Email/password auth via Firebase JS SDK + Zustand stores for auth and user state

**Deliverables**:
- `src/services/firebase/config.ts` — Firebase JS SDK init from env vars
- `src/services/firebase/auth.ts` — signUp, signIn, signOut, onAuthStateChanged
- `src/stores/authStore.ts` — user, isAuthenticated, isLoading, actions
- `src/stores/userProfileStore.ts` — displayName, language, subscription tier
- `src/hooks/useAuth.ts`, `src/hooks/useAuthGuard.ts`
- Updated SignUpScreen, LogInScreen, LoadingScreen with real forms + validation

**Acceptance Criteria**:
- [ ] Sign up with email/password → land on MainScreen
- [ ] Log in with existing account works
- [ ] Auth persists across app restart (auto-login)
- [ ] Sign out returns to LogIn screen
- [ ] Form validation shows inline errors
- [ ] Loading states on submit buttons

---

### Phase 4: Main Screen Physics Engine

| | |
|---|---|
| **Agent** | mobile-dev |
| **Size** | L |
| **Expo Go** | Yes |
| **Dependencies** | Phase 3 |
| **Parallel with** | Phase 6 |

**Goal**: Interactive physics-based bouncing ball home screen with Matter.js

**Deliverables**:
- `src/engine/` — PhysicsEngine.ts, BallBody.ts, CollisionHandler.ts, types.ts
- `src/components/game/` — PhysicsCanvas, Ball, BallRenderer
- `src/hooks/usePhysicsEngine.ts`
- Updated MainScreen with full physics scene

**Physics Configuration**:
- Gravity: 0.8
- Ball restitution: 0.7
- Balls spawn at top and fall with gravity
- Swipe applies force + haptic feedback
- Tap navigates to GamePlayScreen
- Cap at 15-20 rendered balls
- Pause on screen unfocus
- Use Matter.Sleeping for settled balls

**Acceptance Criteria**:
- [ ] 4-8 colorful balls bounce naturally on screen
- [ ] Tap on ball navigates to GamePlayScreen
- [ ] Swipe triggers haptic + ball movement
- [ ] 45+ fps on mid-range device
- [ ] Physics pauses when app backgrounds

---

### Phase 5: Game Content Creation + Media

| | |
|---|---|
| **Agent** | mobile-dev |
| **Size** | L |
| **Expo Go** | Yes |
| **Dependencies** | Phase 4 |
| **Parallel with** | Phase 6 |

**Goal**: Create/edit games with image picking + audio recording + TTS

**Deliverables**:
- `src/services/media/` — audioRecorder, audioPlayer, tts, imagePicker
- `src/stores/gameStore.ts` — games list, CRUD actions (local-only for now)
- `src/stores/gameCreationStore.ts` — wizard state machine
- `src/components/game/` — GameGrid, GameTile, AudioRecordButton, ImagePickerButton
- Updated screens: GamePlayScreen (dynamic grid with audio), CreateGameScreen, AddImageVoiceCueScreen, EditMyGamesScreen, EditGameScreen

**Audio Priority**: Pre-recorded file → User recording → TTS fallback
**Recording Specs**: AAC .aac, 44100Hz, mono, max 3s (hold-to-record)

**GamePlayScreen UI**:
- Bundled packs: shows tile label text (e.g., "giraffe") above grid + TTS audio cue
- Custom games: no text label shown, audio-only cues from user recordings
- Dynamic tile sizing: 4 tiles (140px, 2-col), 6 tiles (130px, 2-col), 9 tiles (96px, 3-col)
- Removed: Header, progress counter, "Tap the right picture!" hint
- Back button: teal arrow icon, bottom-left corner
- Audio mode reset on mount (fixes playback after recording screen)

**Acceptance Criteria**:
- [ ] Create a game with 4, 6, or 9 tiles (each has image + voice recording)
- [ ] Play game: audio prompt plays, correct/incorrect feedback works
- [ ] Edit existing game (change images, re-record audio)
- [ ] Delete game with confirmation
- [ ] Games persist locally across app restarts
- [ ] TTS plays correctly for all 5 languages

---

### Phase 6: Backend (Firestore + Cloud Functions)

| | |
|---|---|
| **Agent** | backend-dev |
| **Size** | M |
| **Expo Go** | N/A (backend only) |
| **Dependencies** | Phase 1 |
| **Runs parallel with** | Phases 2-5 |

**Goal**: Firestore schema, security rules, and Cloud Functions deployed to emulators

**Deliverables**:
- `firebase/` — firestore.rules, firebase.json, .firebaserc
- `firebase/functions/src/` — onCreate (user profile), onDelete (COPPA data purge), syncGame, webhook stub
- `src/types/` — firestore.ts, game.ts, user.ts (shared TypeScript interfaces)
- Firestore rules unit tests

**Collections**: users/{userId}, users/{userId}/customGames/{gameId}, gamePacks/{packId}, feedback/{feedbackId}, appConfig/global

**Security Rules**:
- Users can only read/write their own user document and subcollections
- gamePacks are read-only for all authenticated users
- appConfig is read-only for all authenticated users
- feedback is write-only (users can submit but not read others')

**Acceptance Criteria**:
- [ ] Firebase emulators start successfully
- [ ] Security rules unit tests pass
- [ ] Cloud Functions deploy to emulators
- [ ] COPPA data purge function deletes all user data
- [ ] Shared TypeScript types match Firestore schema

---

### Phase 7: Frontend ↔ Backend Integration

| | |
|---|---|
| **Agent** | coder |
| **Size** | L |
| **Expo Go** | Yes |
| **Dependencies** | Phase 5 + Phase 6 (join point) |

**Goal**: Connect all frontend state to Firestore. Upload media to Cloud Storage. Real-time sync.

**Deliverables**:
- `src/services/firebase/firestore.ts` — CRUD for games + user profiles
- `src/services/firebase/storage.ts` — upload/download images + audio
- Updated Zustand stores to sync with Firestore (not just local)
- Updated MainScreen to load real game data from Firestore
- Updated ParentControlsScreen, AgeVerificationScreen, LanguageSelectionModal

**Acceptance Criteria**:
- [ ] Games created on device sync to Firestore
- [ ] Media uploads to Cloud Storage successfully
- [ ] Data visible on re-login (different device/session)
- [ ] App works offline with local cache (Firestore offline persistence)
- [ ] Language selection persists to Firestore
- [ ] User profile updates sync correctly

---

### Phase 7.5: Media Persistence + Image Optimization (Pre-Native)

| | |
|---|---|
| **Agent** | coder |
| **Size** | S |
| **Expo Go** | Yes |
| **Dependencies** | Phase 7 |

**Goal**: Fix image persistence (same temp-file bug as audio) + resize images before storage/upload. These fixes are Firebase SDK-agnostic and survive the Phase 8 native migration.

**Background**: Audio recordings were stored as temp OS file URIs that iOS/Android evict between sessions (fixed in audio recording persistence patch). Images from `expo-image-picker` have the exact same problem — they return temp cache paths that the OS can delete. Additionally, phone photos are ~2000x2000+ pixels but tiles display at 100-140px, wasting storage and bandwidth.

**Deliverables**:
- `src/services/media/imagePicker.ts` — After picking/capturing, resize to 500x500 via `expo-image-manipulator` (already installed v14.0.8), compress to JPEG 0.8, then copy to `{documentDirectory}images/` permanent storage (same pattern as `audioRecorder.ts`). Return permanent URI.
- Auth gate on game creation — `AddImageVoiceCueScreen.tsx` checks `useAuthStore.user` on mount; redirects to login if not authenticated (ensures every game has a `userId` for cloud upload)

**Acceptance Criteria**:
- [ ] Images survive app restart (not evicted by OS temp cleanup)
- [ ] Images are 500x500 JPEG (~40-80KB each, down from ~3MB)
- [ ] Unauthenticated users cannot reach the game creation flow

---

### Phase 8: Native Migration (Dev Client) + Cloud Sync

| | |
|---|---|
| **Agent** | mobile-dev |
| **Size** | L |
| **Expo Go** | **NO** (switches to Dev Client) |
| **Dependencies** | Phase 7.5 |

**Goal**: ONE migration phase — swap Firebase JS SDK → native SDK, add social auth + RevenueCat + push notifications + **reliable cloud sync with blocking upload**

**Cloud Sync Additions** (essential — users must access games across devices):

The existing upload pipeline (`syncService.ts`, `storageService.ts`) uses fire-and-forget uploads with silent error swallowing. Games end up in Firestore with local `file://` URIs that are useless on other devices. Phase 8 fixes this alongside the native SDK migration so we only write the upload code once (with native Firebase).

- `src/services/firebase/syncService.ts` — New `saveGameWithUpload(userId, game)` function: blocking upload that **propagates errors** instead of swallowing them. Uploads all tile images + audio to Firebase Storage, gets cloud `https://` URLs, saves metadata to Firestore with cloud URLs, returns the updated game object.
- `src/services/firebase/storageService.ts` — Rewrite internals for `@react-native-firebase/storage`. Fix audio path extension `.m4a` → `.aac`.
- `src/screens/AddImageVoiceCueScreen.tsx` — FINISHED handler becomes blocking: show upload spinner overlay ("SAVING YOUR GAME..."), `await saveGameWithUpload()`, on success navigate to MainScreen, on failure show Alert with retry option.
- `src/stores/gameStore.ts` — New `addGameLocal(game)` action: saves to AsyncStorage **without** triggering background cloud sync (since upload already completed). Stores cloud `https://` URLs locally so the app can work offline from cache.
- Cross-device sync already works: `useFirestoreSync.ts` calls `syncCustomGames()` on login, which fetches games from Firestore with cloud URLs. `expo-image` and `expo-av` both support `https://` URIs natively.

**Upload UX**: Blocking with progress — user sees spinner after tapping FINISHED, waits for upload to complete. Simple and reliable. If upload fails (no connection), user gets an Alert and can retry. Games are never half-saved.

**Estimated upload size per game**: 6 tiles × ~60KB image + ~100KB audio ≈ ~1MB total (after Phase 7.5 image optimization)

**Deliverables**:
- `app.config.ts` (dynamic config with config plugins), `eas.json`
- Migrate `src/services/firebase/*.ts` internals to `@react-native-firebase/*` (same public API surface)
- Add Google + Apple sign-in to SignUp/LogIn screens
- `src/services/purchases/revenueCat.ts` — init, offerings, purchase flow
- `src/stores/subscriptionStore.ts`
- `src/services/firebase/messaging.ts` — push notification registration
- Wire RevenueCat purchase flow into Unlock Premium screen (StartTrialModal) Continue + Restore handlers

**New Packages**:
- `@react-native-firebase/*` (app, auth, firestore, storage, messaging, functions)
- `react-native-purchases`
- `@react-native-google-signin/google-signin`
- `expo-apple-authentication`

**Acceptance Criteria**:
- [ ] App builds via EAS Dev Client (not Expo Go)
- [ ] Google sign-in works
- [ ] Apple sign-in works
- [ ] RevenueCat shows offerings (products configured in dashboard)
- [ ] Sandbox IAP purchase completes successfully
- [ ] Push notification token registers
- [ ] No data loss from Firebase JS → native migration
- [ ] All existing functionality still works

---

### Phase 9: Subscriptions + Parental Controls Wiring

| | |
|---|---|
| **Agent** | coder |
| **Size** | M |
| **Expo Go** | No |
| **Dependencies** | Phase 8 |

**Goal**: Complete subscription gating logic, wire all parent controls, feedback form

**Deliverables**:
- `src/services/subscription/gating.ts` — feature gating per subscription tier
- `src/components/game/LockedOverlay.tsx` — lock icon + upgrade prompt
- Updated FeedbackModal (star rating + text → Firestore)
- Updated MainScreen (locked balls for premium packs)
- Updated CreateGameScreen (free tier limit enforcement)
- Complete ParentControlsScreen (all 8 buttons functional)

**Subscription Tiers**:
- **Free**: Preloaded packs only, 1 custom game, English only
- **Trial** (7 days): All features unlocked
- **Premium**: Unlimited everything

**Acceptance Criteria**:
- [ ] Free users see lock icons on premium content
- [ ] Free users limited to 1 custom game (upgrade prompt on 2nd)
- [ ] Free users see lock on non-English languages
- [ ] Trial/premium users have full access to everything
- [ ] Feedback form submits rating + text to Firestore
- [ ] All 8 parent control buttons are functional
- [ ] "Manage Subscription" links to native platform settings
- [ ] "Delete Account" triggers full COPPA data purge

---

### Phase 10: Polish + Accessibility + Performance

| | |
|---|---|
| **Agent** | reviewer + mobile-dev |
| **Size** | M |
| **Expo Go** | No |
| **Dependencies** | Phase 9 |

**Goal**: Accessibility audit, performance optimization, animations, splash screen, app icon

**Deliverables**:
- All screens + components: `accessibilityLabel`, `accessibilityRole`, `accessibilityHint` props
- Splash screen + app icon assets
- Performance optimizations: React.memo on list items, useCallback stabilization, physics engine optimization
- Loading screen entrance animation
- Ball entrance/exit animations on Main Screen
- Error boundary component for graceful crash handling

**Acceptance Criteria**:
- [ ] VoiceOver fully navigable on iOS
- [ ] TalkBack fully navigable on Android
- [ ] 45+ fps physics rendering on mid-range devices
- [ ] < 3 second cold start time
- [ ] No memory leaks (verified via profiler)
- [ ] Zero TypeScript errors
- [ ] Zero ESLint warnings
- [ ] All unit tests pass
- [ ] App icon and splash screen display correctly

---

## 3b. Post-Phase 7 UI Redesign (Completed)

After Phase 7 integration, a comprehensive UI redesign was applied:

### Visual Redesign
- **Background**: All screens updated to warm cream `#FFF8E1`
- **Custom fonts**: SuperbusyActivity-Regular (titles), SuperbusyActivity-Text (body), SuperbusyActivity-Outline (decorative)
- **MainScreen**: Colored per-letter "BRIGHT SPROUTS" title, kids illustration, 8 game pack icon balls (insects, jungle-animals, vegetables, nature, fruits, sea-animals, farm-animals, vehicles), triangular corner buttons for settings/add
- **AgeVerificationScreen**: Simplified to centered number pad only (removed title/illustration), scaled UI elements
- **CreateGameScreen**: Branded title section, simple underline text input for game name, teal NEXT button, removed cover image upload requirement
- **AddImageVoiceCueScreen**: Branded title section matching CreateGameScreen, all-caps prompt, tile count selector (4/6/9 pill buttons), dynamic tile sizing (4: 140px 2-col, 6: 130px 2-col, 9: 100px 3-col), clean white rounded tiles with plus icon placeholders, teal FINISHED button, back arrow bottom-left. Empty tiles skip the editor modal and go directly to Take Photo/Choose from Library action sheet; after image selection the editor modal opens for voice recording. Voice-only recording (no text label/TTS fallback): hold-to-record interaction (max 3s, auto-stops on release), 72px mic button with stable layout (info appears to the right, button never shifts), modal cannot be dismissed until voice is recorded, Done button disabled without recording
- **AudioRecordButton**: Hold-to-record UX (onPressIn/onPressOut), 72px button, 3s max with auto-stop timer, stable centered layout with duration/re-record to the right. Optimistic UI update (recording state shown instantly on press, reverts on failure). Microphone permission pre-requested on mount for zero-latency first tap
- **Game Creation Store**: Added `tileCount` state (4 | 6 | 9) with `setTileCount` action that dynamically resizes the tiles array, preserving existing tile data when expanding. Removed cover image requirement from `isComplete` check. Default tile count changed from 9 to 4

### Free-Tier Gating
- **Custom game limit**: Free users can create 1 custom game. Gate checks on CreateGameScreen mount only (ref-guarded `useEffect`), counts only completed games. Redirect to Unlock Premium when starting 2nd game
- **Tile count lock**: 6 and 9 tile options show dimmed with lock icon for free users. Tapping navigates to Unlock Premium. Only 4 tiles available on free tier
- **Premium pack balls**: Locked packs on MainScreen show lock badge, tapping navigates to Unlock Premium
- **Image picker optimization**: Camera permission pre-requested on AddImageVoiceCueScreen mount, image quality 0.7 for faster processing, console.log calls removed

### Haptic Feedback (App-Wide)
Added `expo-haptics` tactile feedback to every interactive element across 18 files:

| Interaction | Haptic Type | Files |
|-------------|------------|-------|
| Button press | `impactAsync(Light)` | Button.tsx (covers all screens) |
| Back navigation | `impactAsync(Light)` | Header.tsx, all screen back buttons |
| Modal dismiss | `impactAsync(Light)` | Modal.tsx |
| Tile tap (game) | `impactAsync(Light)` | GameTile.tsx |
| Number pad digit | `impactAsync(Light)` | AgeVerificationScreen |
| Number pad clear/submit | `impactAsync(Medium)` | AgeVerificationScreen |
| Destructive actions | `impactAsync(Medium)` | Sign out, delete, clear |
| Audio record/stop | `impactAsync(Medium)` | AudioRecordButton.tsx |
| Recording saved | `notificationAsync(Success)` | AudioRecordButton.tsx |
| Recording failed | `notificationAsync(Error)` | AudioRecordButton.tsx |
| Playback finished | `impactAsync(Light)` | AudioRecordButton.tsx |
| Correct answer | `notificationAsync(Success)` | GamePlayScreen |
| Wrong answer | `notificationAsync(Error)` | GamePlayScreen |
| Celebration | `notificationAsync(Success)` | CelebrationOverlay.tsx |
| Keyboard typing | `selectionAsync()` | TextInput.tsx, CreateGameScreen |
| Ball swipe | `impactAsync(Light)` | Ball.tsx (already existed) |

### Custom Ball Image Preview
Custom game balls on the MainScreen now display the first tile's image inside the ball with a semi-transparent pastel color overlay, matching the visual richness of bundled pack icon balls:
- **Image source**: First tile's `imageThumbnailUrl` (efficient for ~70px circle), falls back to `coverImageUrl`, then solid color
- **Rendering**: 80% inner circle with `contentFit="cover"`, circular clipping via `borderRadius` + `overflow: hidden`
- **Pastel overlay**: Absolute-positioned view using the ball's assigned color at 40% opacity — gives a cohesive tinted look
- **Fallback**: Games with no tile images yet render the existing solid pastel circle
- **Files changed**: `Ball.tsx` (3-way render branch: icon / image+overlay / solid), `MainScreen.tsx` (image source priority)

### Bundled Game Packs (8 total)
| Pack | Icon | Premium |
|------|------|---------|
| Insects | lady_bug_icon.png | No |
| Jungle Animals | monkey_icon.png | No |
| Vegetables | broccoli_icon.png | No |
| Nature | mountain_icon.png | Yes |
| Fruits | banana_icon.png | No |
| Sea Animals | fish_icon3.png | Yes |
| Farm Animals | pig_icon.png | Yes |
| Vehicles | car_icon.png | Yes |

### Unlock Premium Screen (Unified Subscription Modal)
Merged `StartTrialModal` and `PlanSelectionModal` into a single unified Unlock Premium screen:
- **StartTrialModal.tsx**: Complete rewrite as full-screen Unlock Premium with colorful per-letter "UNLOCK PREMIUM" title, 3 benefit rows (teal checkmark circles), trial toggle (Switch, defaults ON), radio-style plan cards (Yearly pre-selected with -20% badge, Monthly), "CONTINUE" teal button, "RESTORE PURCHASE" underlined link
- **PlanSelectionModal.tsx**: Thin redirect — `navigation.replace('StartTrial', {})` in useEffect, keeps route alive
- Color map: UNLOCK (pink, yellow, blue, green, purple, teal), PREMIUM (teal, blue, sky, yellow, green, peach, pink)
- Close X: `#EF476F` icon on `#FDE8EC` circle
- Checkmark circles: `#8ECFC0` bg, white icon
- Trial toggle: `#A8D8B9` track, `#06D6A0` thumb
- Selected plan: `#8ECFC0` border, `#F0FAF7` bg
- Discount badge: `#FFD166` bg, `#8B7E5A` text
- Continue button: `#8ECFC0` bg, white text, fontSize 24
- Haptics: Light on close/plan/toggle/restore, Medium on Continue
- Handlers stub to `goBack()` — RevenueCat wiring deferred to Phase 9

### App Icon & Splash Screen
- **App icon**: Custom sprout illustration (`assets/images/icon.png`, 1024x1024) — leaves, mountains, lightning bolt, rainbow on white
- **Adaptive icon** (Android): Same sprout illustration (`assets/images/adaptive-icon.png`)
- **Splash screen**: Kids illustration + colorful "BRIGHT SPROUTS" title + subtitle centered on cream `#FFF8E1` background (`assets/images/splash-icon.png`, 1284x2778)
- **Splash hold**: `expo-splash-screen` `preventAutoHideAsync()` keeps splash visible for minimum 2 seconds (`MIN_SPLASH_MS` in `src/App.tsx`), hides after fonts load AND timer elapses

### Android-Specific Fixes
Resolved 4 rendering issues identified during first Android APK testing:

| Issue | Root Cause | Fix | File |
|-------|-----------|-----|------|
| Splash screen tiny | Android used top-level splash with `resizeMode: "contain"` | Added `android.splash` block with `resizeMode: "cover"` | `app.json` |
| Navigation bar overlapping bottom | Missing bottom safe area inset | Added `'bottom'` to `ScreenContainer` edges on MainScreen | `MainScreen.tsx` |
| Grey outlines on balls | Android `elevation` renders harsh grey rings on circles | `Platform.select` — iOS keeps `shadow*` props, Android skips elevation | `Ball.tsx` |
| System font instead of custom font | Android cannot combine `fontWeight` with custom `fontFamily` — falls back to system font entirely | Replaced `fontFamilies.regular` + `fontWeight: '600'/'700'` with `fontFamilies.title` (inherently bold variant) and removed fontWeight | `AddImageVoiceCueScreen.tsx`, `CreateGameScreen.tsx`, `AgeVerificationScreen.tsx` |

**Key Android pattern**: Never use `fontWeight` alongside a custom `fontFamily`. Use separate font files for weight variants. `fontFamilies.title` (SuperbusyActivity-Regular) is the bold variant; `fontFamilies.regular` (SuperbusyActivity-Text) is the normal weight.

### Audio Play Button State
The play button in `AudioRecordButton.tsx` now has a clear "playing" state instead of just flashing:
- Button color changes from accent to darker teal (`#6BA89E`) while audio is playing
- "PLAYING..." label appears next to the button during playback
- Icon switches from play arrow to stop icon
- When playback finishes, button returns to normal accent color + play icon

### Age Verification Context Titles
`AgeVerificationScreen.tsx` now shows context-dependent titles based on the `destination` route param:
- **"+" button → CreateGame**: 3-tier titles — "CREATE YOUR OWN GAME" (28px primary), "PARENTS ONLY" (20px teal secondary), "PLEASE ENTER YOUR YEAR OF BIRTH" (16px body copy)
- **Settings → ParentControls**: 2-tier titles — "PARENT CONTROLS" (28px primary), "PLEASE ENTER YOUR YEAR OF BIRTH" (16px body copy)
- All copy in uppercase throughout
- Disclaimer text retained at bottom: "THIS INFORMATION WILL NOT BE STORED OR SHARED."

### Edit Game Screen — Cover Image Removed
Removed the Cover Image section from `EditGameScreen.tsx` since cover images are not used in gameplay:
- Removed `coverImageUri` state, `setCoverImageUri`, `handleCoverImageSelected`
- Removed "Cover Image" label + `ImagePickerButton` from the UI
- Removed `coverImageUrl`/`coverImageThumbnailUrl` from the `updateGame()` call
- Removed unused `coverImageContainer` style
- Tiles section and all other editing functionality preserved

### TestFlight Distribution
- **EAS configured**: `eas.json` with development/preview/production build profiles
- **EAS Update**: Configured with `runtimeVersion` policy `appVersion` and update URL in `app.json`
- **Project ID**: `5e0555eb-9a18-49d3-ae58-3217bfffe324` (Expo account: `galaur`)
- **Bundle ID**: `com.brightsprouts.app`
- **Build command**: `eas build --profile production --platform ios`
- **Submit command**: `eas submit --platform ios` (uploads to App Store Connect)
- **TestFlight**: External testers invited by email, builds available after Apple review
- **expo-av plugin**: Added to `app.json` plugins for microphone permission in production builds (`NSMicrophoneUsageDescription`)

---

## 4. Execution Summary

| Phase | Name | Agent | Size | Expo Go? | Parallel? |
|-------|------|-------|------|----------|-----------|
| 0 | Docker + Scaffold | coder | S | Yes | — |
| 1 | Design System | mobile-dev | M | Yes | — |
| 2 | Navigation + Shells | mobile-dev | M | Yes | with Phase 6 |
| 3 | Auth + State | coder | M | Yes | with Phase 6 |
| 4 | Physics Engine | mobile-dev | L | Yes | with Phase 6 |
| 5 | Content Creation | mobile-dev | L | Yes | with Phase 6 |
| 6 | Backend (Firestore) | backend-dev | M | N/A | with Phases 2-5 |
| 7 | Integration | coder | L | Yes | — (join point) |
| 7.5 | Media Persistence + Image Optimization | coder | S | Yes | — |
| 8 | Native Migration + Cloud Sync | mobile-dev | L | **No** | — |
| 9 | Subscriptions | coder | M | No | — |
| 10 | Polish + QA | reviewer + mobile-dev | M | No | — |

---

## 5. Swarm Configuration

```
Topology: hierarchical (2 parallel tracks)
Max agents: 3 (coordinator + 1 frontend + 1 backend)

Lead Coordinator
  |
  +-- Frontend Track (sequential: Phases 0→1→2→3→4→5→7→7.5→8→9→10)
  |     Agents: mobile-dev, coder
  |
  +-- Backend Track (Phase 6, then joins frontend at Phase 7)
        Agent: backend-dev
```

---

## 6. Verification Plan

### Per-Phase Verification
1. `npm test` passes
2. `npx tsc --noEmit` passes (zero TypeScript errors)
3. App loads in Expo Go (Phases 0-7) or Dev Client (Phases 8+)
4. `npm run lint` passes (zero warnings)

### Milestone Verification

| Milestone | Verification |
|-----------|-------------|
| Phase 4 complete | FPS benchmark on physical device (target: 45+ fps) |
| Phase 7 complete | End-to-end: create game → sync to Firestore → visible on another device |
| Phase 8 complete | All auth providers work. Sandbox IAP purchase completes |
| Phase 10 complete | Accessibility audit (VoiceOver + TalkBack). Performance profiling. Memory leak check |

### Pre-Submission Checklist
- [ ] All phases complete with acceptance criteria met
- [ ] Full E2E test suite passes
- [ ] Performance benchmarks within targets
- [ ] Accessibility audit passed
- [ ] COPPA legal review completed
- [ ] App Store / Play Store metadata prepared
- [ ] Privacy policy and terms of service published
