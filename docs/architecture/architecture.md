# BrightSprouts - Software Architecture

## 1. Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| **Framework** | React Native + Expo (EAS Build) | Cross-platform, mature ecosystem, OTA updates |
| **Backend** | Firebase (Auth, Firestore, Cloud Storage, Cloud Functions) | No base fee, integrated auth/push, ~$2/mo at launch scale |
| **IAP** | RevenueCat (`react-native-purchases`) | Handles Apple/Google IAP complexity, receipt validation, free under $2.5K MRR |
| **State** | Zustand | Minimal boilerplate, hooks-native, persist middleware |
| **Navigation** | React Navigation v7 | Fine-grained control for non-standard flows (age gates, interceptors) |
| **Physics** | Matter.js + Reanimated | True 2D physics for bouncing balls, 60fps via UI thread rendering |
| **TTS** | expo-speech (on-device) | Zero latency, offline, free. Architecture supports swapping to pre-recorded files later |
| **Audio** | expo-av | Recording voice cues + playing audio files |
| **Images** | expo-image + expo-image-manipulator | High-perf display with caching + client-side compression before upload |
| **Storage** | Cloud sync from day one | Firestore offline persistence + file system cache for media |
| **Haptics** | expo-haptics | Tactile feedback on every interaction: buttons, tiles, keyboard, celebrations |
| **Fonts** | SuperbusyActivity (Regular, Text, Outline) | Custom playful hand-drawn typeface for all UI text |
| **Game Packs** | 8 bundled in app (4 free, 4 premium), custom user-created | Fast first experience with themed icon balls |

---

## 2. Project Structure

```
brightsprouts/
├── app.json / eas.json / tsconfig.json / babel.config.js
├── firestore.rules / firestore.indexes.json
├── assets/
│   ├── fonts/                         # SuperbusyActivity-Regular, Text, Outline
│   ├── images/                        # Logo, splash, icons
│   ├── audio/                         # Loading screen giggle sound
│   └── game-packs/                    # 8 bundled packs with icon images
│       └── icons/                    # lady_bug, monkey, broccoli, mountain, banana, fish, pig, car
├── src/
│   ├── navigation/                    # React Navigation setup
│   │   ├── RootNavigator.tsx
│   │   ├── AuthNavigator.tsx
│   │   ├── MainNavigator.tsx
│   │   └── types.ts
│   ├── screens/                       # One file per screen
│   │   ├── LoadingScreen.tsx
│   │   ├── SignUpScreen.tsx
│   │   ├── LogInScreen.tsx
│   │   ├── MainScreen.tsx             # Physics balls home
│   │   ├── GamePlayScreen.tsx         # 3x3 game grid
│   │   ├── AgeVerificationScreen.tsx
│   │   ├── ParentControlsScreen.tsx
│   │   ├── CreateGameScreen.tsx
│   │   ├── AddImageVoiceCueScreen.tsx
│   │   ├── EditMyGamesScreen.tsx
│   │   └── EditGameScreen.tsx
│   ├── modals/                        # Modal presentations
│   │   ├── LanguageSelectionModal.tsx
│   │   ├── StartTrialModal.tsx
│   │   ├── PlanSelectionModal.tsx
│   │   ├── ConfirmationModal.tsx      # Reusable "ARE YOU SURE?"
│   │   └── FeedbackModal.tsx
│   ├── components/
│   │   ├── common/                    # Button, LogoLockup, NumberPad, StarRating
│   │   ├── game/                      # GameGrid, GameTile, CelebrationOverlay
│   │   ├── main-screen/              # PhysicsCanvas, GameBall, BallRenderer
│   │   ├── auth/                      # SocialAuthButton, EmailAuthForm
│   │   └── create-game/              # CreationGrid, VoiceRecorder, AudioPlayback
│   ├── services/
│   │   ├── auth/AuthService.ts
│   │   ├── firestore/FirestoreService.ts, GamePackRepository.ts, UserRepository.ts
│   │   ├── storage/CloudStorageService.ts, LocalCacheService.ts
│   │   ├── audio/AudioService.ts, TTSService.ts, RecordingService.ts
│   │   ├── image/ImagePickerService.ts, ImageProcessingService.ts
│   │   ├── iap/RevenueCatService.ts
│   │   ├── gamepack/GamePackService.ts, BundledPackLoader.ts, RemotePackLoader.ts
│   │   ├── physics/PhysicsEngine.ts, BallPhysics.ts
│   │   └── notifications/NotificationService.ts
│   ├── hooks/                         # useAuth, useGamePlay, useAudio, useSubscription, etc.
│   ├── store/                         # Zustand: AuthStore, GameStore, SubscriptionStore, SettingsStore
│   ├── config/                        # firebase.ts, revenueCat.ts, constants.ts, languages.ts
│   ├── theme/                         # colors.ts, typography.ts, spacing.ts
│   ├── types/                         # game.ts, user.ts, subscription.ts
│   └── utils/                         # imageUtils, audioUtils, shuffleUtils, coppaUtils
├── functions/                         # Firebase Cloud Functions (separate deploy)
│   └── src/
│       ├── auth/onUserCreated.ts
│       ├── notifications/trialReminder.ts
│       ├── feedback/onFeedbackSubmitted.ts
│       └── account/onAccountDeleted.ts  # COPPA: purge all user data
├── tests/                             # unit/, integration/, e2e/
├── docs/
├── config/
└── scripts/
```

---

## 3. Navigation Architecture

```
RootNavigator (Stack, headerShown: false)
├── LoadingScreen                      # <2s, logo + giggle audio
├── AuthNavigator (Stack)
│   ├── SignUpScreen                   # Email, Facebook, Apple, Google
│   └── LogInScreen
├── MainNavigator (Stack)
│   ├── MainScreen                     # Physics balls
│   ├── GamePlayScreen                 # 3x3 grid game
│   ├── AgeVerificationScreen          # Birth year number pad
│   ├── ParentControlsScreen
│   ├── EditMyGamesScreen
│   ├── CreateGameScreen
│   ├── EditGameScreen
│   └── AddImageVoiceCueScreen
└── ModalGroup (presentation: 'modal')
    ├── LanguageSelectionModal
    ├── StartTrialModal              # Unified "Unlock Premium" screen (trial + plan selection)
    ├── PlanSelectionModal            # Redirects to StartTrialModal
    ├── ConfirmationModal
    └── FeedbackModal
```

No tab navigator — all navigation is push-based from MainScreen hub. Keeps toddler-facing UI clean and simple.

---

## 4. Data Model (Firestore)

### Collections

#### `users/{userId}`
| Field | Type | Description |
|-------|------|-------------|
| email | string | User's email address |
| displayName | string | User's display name |
| authProvider | string | "email", "google", "apple", "facebook" |
| selectedLanguage | string | "en", "es", "pt", "de", "zh" |
| subscriptionStatus | string | "free", "trial", "premium", "expired" |
| revenueCatId | string | RevenueCat customer ID |
| createdAt | timestamp | Account creation time |
| updatedAt | timestamp | Last profile update time |

#### `users/{userId}/customGames/{gameId}` (subcollection)
| Field | Type | Description |
|-------|------|-------------|
| name | string | Game name |
| coverImageUrl | string | Full-size cover image URL |
| coverImageThumbnailUrl | string | 200x200 thumbnail URL |
| tiles | array | Array of 9 tile objects |
| tiles[n].index | number | Tile position (0-8) |
| tiles[n].imageUrl | string | Full-size tile image URL |
| tiles[n].imageThumbnailUrl | string | Thumbnail URL |
| tiles[n].audioUrl | string? | Recorded voice cue URL |
| tiles[n].label | string | Text label for TTS fallback |
| isComplete | boolean | All 9 tiles have image + audio/label |
| createdAt | timestamp | Game creation time |
| updatedAt | timestamp | Last edit time |

#### `gamePacks/{packId}`
| Field | Type | Description |
|-------|------|-------------|
| name | string | Pack display name |
| slug | string | URL-safe identifier |
| iconUrl | string | Pack icon image URL |
| isBundled | boolean | Included in app binary |
| isPremium | boolean | Requires subscription |
| version | number | Content version for updates |
| sortOrder | number | Display order |
| supportedLanguages | string[] | ["en", "es", "pt", "de", "zh"] |
| tiles | array | Array of 9 tile objects |
| tiles[n].imageUrl | string | Image URL (remote) |
| tiles[n].imageBundlePath | string? | Local path (bundled packs) |
| tiles[n].labels | map | { en: "cat", es: "gato", ... } |
| tiles[n].audioUrls | map? | { en: "url", es: "url", ... } |

#### `feedback/{feedbackId}`
| Field | Type | Description |
|-------|------|-------------|
| userId | string | Submitting user's ID |
| rating | number | 1-5 star rating |
| message | string | Feedback text |
| platform | string | "ios" or "android" |
| createdAt | timestamp | Submission time |

#### `appConfig/global`
| Field | Type | Description |
|-------|------|-------------|
| minimumAppVersion | string | Force update threshold |
| freeCustomGameLimit | number | Max custom games for free tier (1) |
| trialDurationDays | number | Trial length (7) |
| availableLanguages | string[] | ["en", "es", "pt", "de", "zh"] |

### Cloud Storage Structure

```
gs://brightsprouts/
├── users/{userId}/games/{gameId}/
│   ├── tile-0-image.webp
│   ├── tile-0-audio.m4a
│   ├── tile-1-image.webp
│   ├── tile-1-audio.m4a
│   └── ... (up to tile-8)
├── game-packs/{packId}/
│   ├── images/
│   └── audio/{lang}/
└── app-assets/
```

---

## 5. Audio System

### Priority Chain

When playing a game cue, the system checks sources in this order:

1. **Pre-recorded audio file** — if `audioUrls[currentLanguage]` exists → play via expo-av
2. **User-recorded voice cue** — if `audioUrl` exists (custom games only) → play via expo-av
3. **TTS fallback** — always available → play via expo-speech using `labels[currentLanguage]`

This architecture allows pre-recorded human voice files to be swapped in at any time by populating the `audioUrls` field — no code changes needed.

### Recording Specs

| Parameter | Value |
|-----------|-------|
| Format | AAC (.m4a) |
| Sample rate | 44100 Hz |
| Channels | Mono |
| Bitrate | 128 kbps |
| Max duration | 10 seconds |
| Approx. file size | ~160 KB per cue |

### TTS Phrase Templates

| Language | Template |
|----------|----------|
| English | "Where is the {label}?" |
| Spanish | "Donde esta el {label}?" |
| Portuguese | "Onde esta o {label}?" |
| German | "Wo ist der/die/das {label}?" |
| Chinese | "{label}在哪里?" |

---

## 6. Physics Engine (Main Screen)

### Configuration

| Parameter | Value |
|-----------|-------|
| Engine | Matter.js |
| Rendering | Reanimated SharedValues (UI thread, 60fps) |
| Gesture handling | react-native-gesture-handler |
| Haptic feedback | expo-haptics |
| Gravity | 0.8 |
| Ball restitution | 0.7 |
| Max rendered balls | 15-20 |

### Behavior

- Balls spawn at top of screen with slight random horizontal offset
- Gravity pulls balls downward; they bounce off walls, floor, and each other
- **Swipe**: Applies velocity force to nearest ball + triggers haptic
- **Tap**: Navigates to GamePlayScreen for the tapped ball's game pack
- Settled balls use `Matter.Sleeping` for performance
- Physics simulation pauses when screen loses focus (app background, navigation away)
- Additional balls beyond the max are paginated (not rendered until space opens)

---

## 7. Image Pipeline

```
User photo (possibly 12MP)
    ↓
expo-image-picker (camera or photo library)
    ↓
ImageProcessingService:
    ├── Resize to 800x800 max (maintaining aspect ratio)
    ├── Compress to WebP @ 80% quality (~50-200KB)
    ├── Generate 200x200 thumbnail
    └── Generate 100x100 circle crop (for ball icon on Main Screen)
    ↓
CloudStorageService: upload to Firebase Cloud Storage
    ↓
FirestoreService: save URLs to tile document
```

All image processing happens client-side before upload to minimize storage costs and bandwidth usage.

---

## 8. Offline Strategy

| Feature | Offline? | How |
|---------|----------|-----|
| Bundled game packs | Yes | Included in app binary |
| Downloaded game packs | Yes (after first download) | File system cache via expo-file-system |
| User-created games | Yes (after sync) | Firestore offline persistence + local file cache |
| Game play | Yes | All logic is client-side |
| TTS audio | Yes | On-device speech synthesis (expo-speech) |
| Creating games offline | Queued | Write locally, upload media when connected |
| Auth / Sign up | No | Requires network connection |

Firestore SDK provides built-in offline persistence — reads serve from cache when offline, writes queue and sync when reconnected. Media files are cached locally after first download using expo-file-system.

---

## 9. Security & COPPA Compliance

### Design Principles

- **Only parents create accounts**; toddlers interact with game content only
- **Age gate is session-only** — birth year is NOT persisted or stored anywhere
- **No child data collection** — architecture prevents it by design
- **No analytics on child interactions** — no tracking of gameplay behavior
- **No ad SDKs** — zero third-party trackers or ad networks

### Data Protection

- Firestore security rules: users can only read/write their own data
- Cloud Storage: 10MB max file size, user-scoped paths (`users/{userId}/...`)
- All media uploads are scoped to the authenticated user's directory
- File path sanitization to prevent directory traversal

### Account Deletion (COPPA Data Purge)

When a user taps "Delete Account":
1. Double confirmation dialog ("Are you absolutely sure?")
2. Triggers `onAccountDeleted` Cloud Function
3. Cloud Function purges ALL user data:
   - Firestore: user document + all subcollections (custom games)
   - Cloud Storage: all files in `users/{userId}/` path
   - Firebase Auth: delete auth record
4. User is signed out and returned to Sign Up screen

### Legal Requirement

COPPA-specialized attorney review required before app store submission.

---

## 10. Package Dependencies

### Core (~35-40 packages total)

| Category | Packages |
|----------|----------|
| **Core** | expo ~52.x, react-native ~0.76.x, typescript ~5.6.x |
| **Navigation** | @react-navigation/native ~7.x, @react-navigation/native-stack ~7.x |
| **Firebase** | @react-native-firebase/app, /auth, /firestore, /storage, /messaging, /functions (all ~21.x) |
| **Auth Providers** | @react-native-google-signin/google-signin ~13.x, @invertase/react-native-apple-authentication ~2.x, react-native-fbsdk-next ~13.x |
| **State** | zustand ~5.x, @react-native-async-storage/async-storage ~2.x |
| **IAP** | react-native-purchases ~8.x |
| **Audio** | expo-speech ~13.x, expo-av ~15.x |
| **Physics/Animation** | matter-js ~0.20.x, react-native-reanimated ~3.x, react-native-gesture-handler ~2.x |
| **Images** | expo-image ~2.x, expo-image-picker ~16.x, expo-image-manipulator ~13.x |
| **UI** | expo-font, expo-haptics, expo-splash-screen, react-native-svg, expo-blur |
| **Offline** | @react-native-community/netinfo ~11.x, expo-file-system ~18.x |
| **Notifications** | expo-notifications ~0.29.x (display) + @react-native-firebase/messaging (FCM) |

### Expo Go vs Dev Client

- **Phases 0-7** (Expo Go compatible): Use `firebase` JS SDK instead of `@react-native-firebase/*`. Email-only auth. Mock IAP.
- **Phases 8-10** (Dev Client required): Switch to native Firebase SDK, add social auth, RevenueCat, push notifications.

---

## 11. CI/CD Pipeline

### Build Profiles (EAS Build)

| Profile | Use Case |
|---------|----------|
| development | Dev client for local testing |
| preview | Internal testing (TestFlight / Internal Track) |
| production | App Store / Play Store release |

### GitHub Actions

- **On PR**: lint + type check + unit tests
- **On merge to main**: deploy Cloud Functions + Firestore rules
- **On git tag**: EAS Build (production) + EAS Submit to stores

### OTA Updates

EAS Update enables JS-only updates pushed directly to users without app store review. Used for bug fixes and content updates that don't require native code changes.

### Environment Strategy

| Environment | Firebase Project | Purpose |
|-------------|-----------------|---------|
| dev | brightsprouts-dev | Local development |
| staging | brightsprouts-staging | QA / internal testing |
| prod | brightsprouts-prod | Production |

Selected via `APP_ENV` environment variable.

---

## 12. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| RN Firebase + Expo compatibility | Build failures | Requires EAS Build (not Expo Go). Build proof-of-concept with all native modules in Phase 8 first |
| Matter.js performance with many balls | Laggy UI | Cap at 15-20 rendered balls, use Matter.Sleeping for settled balls, benchmark on physical device in Phase 4 |
| COPPA legal compliance | App rejection / legal action | Architecture prevents child data collection by design. Get legal review before submission |
| RevenueCat + Firebase Auth sync | Failed purchases, wrong entitlements | Call `Purchases.logIn(firebaseUserId)` on auth. Test all auth flows with IAP in Phase 8 |
| Offline game creation conflicts | Data loss | Last-write-wins for V1 (unlikely scenario — single device, single parent user) |
| Social auth SDK fragility | Login failures on specific platforms | Email auth as primary fallback. Monitor crash reports per auth provider |
| App binary size with bundled packs | Store size limits | WebP compression, limit to 2-3 bundled packs, lazy-load additional packs |
| TTS voice quality varies by device | Inconsistent audio experience | Architecture supports swapping to pre-recorded audio files at any time without code changes |
