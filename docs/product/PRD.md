# BrightSprouts - Product Requirements Document

## 1. Overview

### Description
BrightSprouts is a mobile learning app for toddlers (ages 1-4) that uses interactive games to teach object recognition, vocabulary, and language skills. Parents create or select game packs with images and audio cues, and toddlers play by tapping the correct image on a 3x3 grid when prompted.

### Problem Statement
Parents of toddlers want engaging, educational screen time that builds vocabulary and object recognition skills. Existing apps are either too complex for toddlers, lack customization, or are loaded with ads and trackers. BrightSprouts provides a simple, safe, and customizable learning experience that parents can tailor to their child's interests and language.

### Target Audience
- **Primary users**: Toddlers ages 1-4 (interact with game screens only)
- **Account holders**: Parents/guardians (create accounts, manage games, handle subscriptions)
- **Secondary**: Preschool teachers and childcare providers

### Success Criteria
- App Store rating of 4.5+ stars
- 70%+ Day-7 retention for free users
- 15%+ free-to-trial conversion rate
- 50%+ trial-to-premium conversion rate
- < 3 second cold start time
- 45+ fps on physics screen across mid-range devices

---

## 2. Subscription Tiers

| Feature | Free | Trial (7 days) | Premium |
|---------|------|-----------------|---------|
| Preloaded game packs | All | All | All |
| Custom game creation | 1 game | Unlimited | Unlimited |
| Languages | English only | All 5 | All 5 |
| Premium game packs | No | Yes | Yes |
| Price | $0 | $0 | $4.99/mo or $47.99/yr |

---

## 3. Supported Languages (V1)

1. English (EN)
2. Spanish (ES)
3. Portuguese (PT)
4. German (DE)
5. Chinese (ZH)

---

## 4. Screen-by-Screen Acceptance Criteria

### 4.1 Loading Screen

**Description**: Splash screen shown on app launch while auth state is determined.

**Acceptance Criteria**:
- [ ] Displays BrightSprouts logo centered on screen
- [ ] Plays a short giggle/chime sound effect on load
- [ ] Shows a subtle loading animation (bouncing dots or spinner)
- [ ] Duration is < 2 seconds
- [ ] Automatically navigates to:
  - Sign Up screen if no authenticated user
  - Main Screen if user is already signed in
- [ ] Warm pastel background color (cream #FAF8F5)

---

### 4.2 Sign Up Screen

**Description**: Account creation for parents. Only parents create accounts.

**Acceptance Criteria**:
- [ ] Email + password sign-up form with validation:
  - Email: valid format, required
  - Password: minimum 8 characters, required
  - Display name: required, 2-50 characters
- [ ] Social auth buttons (V1):
  - Facebook
  - Apple (iOS only)
  - Google
- [ ] Phone number auth: **Deferred to V2**
- [ ] "Already have an account? Log In" link at bottom
- [ ] Form validation errors displayed inline below each field
- [ ] Loading state on submit button (disable + spinner)
- [ ] On success: navigate to Main Screen
- [ ] On error: display error message (email taken, network error, etc.)
- [ ] Social auth buttons use branded colors and logos

---

### 4.3 Log In Screen

**Description**: Returning user authentication.

**Acceptance Criteria**:
- [ ] Email + password login form
- [ ] Same social auth buttons as Sign Up (Facebook, Apple, Google)
- [ ] "Don't have an account? Sign Up" link at bottom
- [ ] "Forgot Password?" link → sends password reset email
- [ ] Form validation errors displayed inline
- [ ] Loading state on submit button
- [ ] On success: navigate to Main Screen
- [ ] On error: display appropriate error message
- [ ] Persists auth across app restarts (auto-login)

---

### 4.4 Main Screen (Home)

**Description**: Physics-based interactive home screen where game packs are represented as bouncing balls. This is the primary toddler-facing screen.

**Acceptance Criteria**:
- [ ] Full-screen physics canvas with bouncing balls
- [ ] Each ball represents a game pack (preloaded, downloaded, or custom)
- [ ] Balls display the game pack's cover image (circular crop)
- [ ] Balls spawn at the top and fall with gravity
- [ ] Balls bounce off walls, floor, and each other naturally
- [ ] **Tap** on a ball → navigates to GamePlay screen for that pack
- [ ] **Swipe** anywhere → applies force to nearest ball + haptic feedback
- [ ] Physics config: gravity 0.8, ball restitution 0.7
- [ ] Maximum 15-20 rendered balls (paginate the rest)
- [ ] Performance: 45+ fps on mid-range devices
- [ ] Pause physics when screen loses focus
- [ ] Bottom-left corner: "+" button (parent action - create game)
  - Tapping "+" routes through **Age Verification** first
  - After passing verification → navigate to Create Game
- [ ] Bottom-right corner: Settings/gear icon (parent action)
  - Tapping gear routes through **Age Verification** first
  - After passing verification → navigate to Parent Controls
- [ ] Premium-only packs show a small lock icon overlay for free users
  - Tapping a locked ball → show Start Trial modal
- [ ] No tab bar, no bottom navigation (clean toddler-facing UI)
- [ ] Background: warm pastel color

---

### 4.5 Game Play Screen

**Description**: The core learning game. A 3x3 grid of images with audio prompts asking the child to find a specific item.

**Acceptance Criteria**:
- [ ] 3x3 grid of image tiles fills most of the screen
- [ ] Each tile displays one image from the game pack
- [ ] Images are shuffled randomly each time the screen loads
- [ ] On screen load, an audio prompt plays: "Where is the {label}?"
  - Audio priority chain:
    1. Pre-recorded audio file (if available for current language)
    2. User-recorded voice cue (custom games)
    3. TTS fallback using expo-speech
- [ ] TTS phrase templates by language:
  - EN: "Where is the {label}?"
  - ES: "Donde esta el {label}?"
  - PT: "Onde esta o {label}?"
  - DE: "Wo ist der/die/das {label}?"
  - ZH: "{label}在哪里?"
- [ ] **Correct tap**:
  - Green highlight/border on correct tile
  - Celebration animation (confetti, stars, or similar)
  - Celebration sound effect
  - After brief celebration → auto-advance to next question (new target, re-shuffle)
- [ ] **Incorrect tap**:
  - Red highlight/border on tapped tile (brief)
  - Gentle "try again" sound
  - Tile shakes briefly
  - Audio prompt replays automatically
- [ ] After all 9 items have been the target → game complete
  - Show celebration overlay
  - "Play Again" and "Back to Home" buttons
- [ ] Back button (top-left) → return to Main Screen
- [ ] Large touch targets (entire tile is tappable)
- [ ] No text labels on screen during gameplay (toddler-facing)

---

### 4.6 Age Verification Screen

**Description**: Simple birth year verification gate to confirm the user is an adult before accessing parent features. This is a session-only check; the birth year is NOT persisted or stored.

**Acceptance Criteria**:
- [ ] Full-screen number pad (0-9 digits)
- [ ] Prompt: "Enter your birth year"
- [ ] 4-digit input field displayed above number pad
- [ ] Input is masked or displayed as entered digits
- [ ] On 4 digits entered:
  - If birth year indicates age 18+ → proceed to requested parent screen
  - If birth year indicates age < 18 → show error, clear input, allow retry
- [ ] Backspace/delete button on number pad
- [ ] Cancel button → return to Main Screen
- [ ] **Session-only**: Birth year is NOT saved to any storage or database (COPPA compliance)
- [ ] No hint text revealing the correct answer range
- [ ] Clean, minimal design (not child-attractive)

---

### 4.7 Create Game Screen

**Description**: First step of custom game creation. Parent names the game and sets a cover image.

**Acceptance Criteria**:
- [ ] Text input for game name (required, 1-50 characters)
- [ ] Cover image picker:
  - "Take Photo" option (camera)
  - "Choose from Library" option (photo library)
  - Preview of selected image
- [ ] Image processing on selection:
  - Resize to 800x800 max
  - Compress to WebP at 80% quality
  - Generate 200x200 thumbnail
  - Generate 100x100 circle crop (for ball display on Main Screen)
- [ ] "Next" button → navigate to Add Image/Voice Cue screen
  - Disabled until name and cover image are provided
- [ ] Cancel button → confirmation dialog → return to Main Screen
- [ ] Free tier: if user already has 1 custom game, show upgrade prompt instead
- [ ] Progress indicator (Step 1 of 2)

---

### 4.8 Add Image/Voice Cue Screen

**Description**: Second step of game creation. Parent adds 9 images with corresponding audio cues (voice recording or TTS text label).

**Acceptance Criteria**:
- [ ] 3x3 grid of tile slots (initially empty)
- [ ] Tapping an empty slot → image picker (camera or library)
- [ ] After image is selected for a slot:
  - Image is processed (resize, compress, thumbnail)
  - Slot shows the image
  - Audio cue options appear:
    - **Record voice**: Tap-and-hold to record (max 10 seconds)
      - Recording specs: AAC (.m4a), 44100Hz, mono, 128kbps
      - Playback button to review recording
      - Re-record option
    - **Type label**: Text input for TTS fallback
      - TTS preview button ("Where is the {label}?")
- [ ] Each tile must have an image AND either a recording or a text label
- [ ] Tapping a filled slot → options to:
  - Replace image
  - Re-record audio
  - Edit text label
  - Remove tile (clear slot)
- [ ] "Save Game" button:
  - Enabled only when all 9 tiles are complete
  - Saves game locally (and syncs to Firestore when connected)
  - Navigate back to Main Screen
  - New ball appears for the created game
- [ ] "Back" button → confirmation if unsaved changes
- [ ] Progress indicator (Step 2 of 2)

---

### 4.9 Unlock Premium Screen (StartTrialModal)

**Description**: Unified premium upgrade screen presented when a free user attempts to access a premium feature (locked game pack, second custom game, or non-English language). Combines trial activation and plan selection into a single screen. The `PlanSelection` route redirects here.

**Layout (top to bottom)**:
1. Close X button (top-right, salmon icon on pink circle)
2. "UNLOCK PREMIUM" colorful per-letter title
3. Subtitle: "ENJOY THESE BENEFITS WHEN YOU UPGRADE TO THE PREMIUM PLAN."
4. 3 benefit rows with teal checkmark circles
5. Trial toggle: "ENABLE 7-DAY FREE TRIAL" + Switch (on by default)
6. Plan cards (radio-style, pill-shaped): Yearly (pre-selected, -20% badge) + Monthly
7. Disclaimer: "NO CHARGES YET. CANCEL ANYTIME."
8. "CONTINUE" teal pill button
9. "RESTORE PURCHASE" underlined link

**Acceptance Criteria**:
- [ ] Full-screen scrollable layout with warm cream background
- [ ] "UNLOCK PREMIUM" title with per-letter pastel colors matching app design system
- [ ] 3 benefit rows: Unlimited Game Creation, Multi-Language Support, Get the Latest Learning Packs
- [ ] Trial toggle defaults to ON with green track/thumb colors
- [ ] Yearly plan pre-selected with radio button and yellow "-20%" discount badge
- [ ] Tapping Monthly switches radio selection with haptic feedback
- [ ] Close X (top-right) dismisses modal with haptic feedback
- [ ] "CONTINUE" button triggers RevenueCat purchase flow (Phase 9 wiring)
- [ ] "RESTORE PURCHASE" link triggers RevenueCat restore (Phase 9 wiring)
- [ ] All text uses custom fonts (SuperbusyActivity) in ALL CAPS
- [ ] Haptics: Light on close/plan select/toggle/restore, Medium on Continue
- [ ] Screen scrolls on smaller devices

### 4.10 Plan Selection Route (Redirect)

**Description**: The `PlanSelection` navigation route now redirects to the Unlock Premium screen (StartTrialModal) via `navigation.replace`. This keeps the route alive for backwards compatibility without breaking any existing navigation calls.

**Acceptance Criteria**:
- [ ] Navigating to PlanSelection immediately redirects to StartTrial
- [ ] No visual flash during redirect
- [ ] All existing callers continue to work without changes

---

### 4.11 Parent Controls Screen

**Description**: Hub for all parent/guardian settings and account management.

**Acceptance Criteria**:
- [ ] Accessed only after passing Age Verification
- [ ] Section: **Account**
  - Display name (editable)
  - Email (read-only)
  - Sign out button → confirmation → return to Log In screen
  - Delete account button → double confirmation → purges all data (COPPA)
- [ ] Section: **Subscription**
  - Current plan display (Free / Trial with days remaining / Premium)
  - "Upgrade" button (free users) → Start Trial or Plan Selection modal
  - "Manage Subscription" button (trial/premium) → links to native iOS/Android subscription management
  - "Cancel Subscription" button → links to native platform subscription settings
- [ ] Section: **Language**
  - Current language displayed
  - "Change Language" button → Language Selection modal
- [ ] Section: **My Games**
  - "Edit My Games" button → navigate to Edit My Games screen
- [ ] Section: **Feedback**
  - "Send Feedback" button → Feedback modal (star rating 1-5 + text message)
- [ ] Back button → return to Main Screen
- [ ] Clean, adult-oriented design (not playful)

---

### 4.12 Language Selection Modal

**Description**: Allows users to select their preferred language for game audio prompts.

**Acceptance Criteria**:
- [ ] List of 5 languages with radio button selection:
  - English
  - Spanish (Espanol)
  - Portuguese (Portugues)
  - German (Deutsch)
  - Chinese (中文)
- [ ] Current language is pre-selected
- [ ] **Free users**:
  - English is selectable (no lock)
  - Other 4 languages show a lock icon
  - Tapping a locked language → Start Trial modal
- [ ] **Premium/Trial users**:
  - All 5 languages are selectable (no locks)
- [ ] "Save" button → updates user profile, persists to Firestore
- [ ] Language change takes effect immediately for all game audio prompts
- [ ] Close/dismiss button (no save)

---

### 4.13 Edit My Games Screen

**Description**: List of all user-created custom games with edit/delete options.

**Acceptance Criteria**:
- [ ] List/grid of custom games showing:
  - Cover image (thumbnail)
  - Game name
  - Number of tiles completed (e.g., "9/9 tiles")
  - Created date
- [ ] Tap on a game → navigate to Edit Game screen
- [ ] Swipe-to-delete or delete icon on each game
  - Confirmation dialog: "Are you sure? This cannot be undone."
  - On delete: removes from Firestore + Cloud Storage (all images, audio)
- [ ] "Create New Game" button (if under free tier limit or premium)
- [ ] Empty state: "No custom games yet. Tap + to create one!"
- [ ] Back button → return to Parent Controls

---

### 4.14 Edit Game Screen

**Description**: Edit an existing custom game's name, cover image, and individual tiles.

**Acceptance Criteria**:
- [ ] Pre-populated with existing game data
- [ ] Editable game name
- [ ] Editable cover image (same picker as Create Game)
- [ ] 3x3 grid showing all 9 tiles with current images
- [ ] Tap a tile to:
  - Replace image
  - Re-record audio
  - Edit text label
- [ ] "Save Changes" button → syncs updates to Firestore
- [ ] "Cancel" button → confirmation if unsaved changes → return to Edit My Games
- [ ] Changes are reflected immediately on Main Screen (ball icon updates)

---

## 5. Technical Requirements

### 5.1 Storage

- All user data syncs to Firebase Firestore with offline persistence enabled
- Media files (images, audio) stored in Firebase Cloud Storage
- Image processing: resize to 800x800 max, WebP compression at 80%, thumbnails at 200x200
- Audio recording: AAC (.m4a), 44100Hz, mono, 128kbps, max 10 seconds per cue (~160KB)
- Cloud Storage limit: 10MB max file size per upload
- Local file system cache for downloaded game packs and media

### 5.2 Game Packs

- 2-3 game packs bundled in app binary (animals, colors, foods)
- Additional packs downloaded on demand from Cloud Storage
- Each pack: manifest.json + 9 images + optional audio per language
- Pack versioning for content updates without app updates
- Bundled packs work fully offline

### 5.3 Subscriptions (RevenueCat)

- Free tier: all preloaded packs, 1 custom game, English only
- 7-day free trial: all features unlocked
- Premium: $4.99/month or $47.99/year
- RevenueCat handles receipt validation, entitlement management
- Free under $2,500 MRR
- "Restore Purchases" available in Plan Selection modal
- Subscription status synced to Firestore user profile

### 5.4 Performance Targets

- Cold start: < 3 seconds
- Physics rendering: 45+ fps on mid-range devices
- Image compression: < 200KB per tile image after processing
- Audio recording: < 160KB per 10-second clip
- App binary size: < 50MB (bundled packs included)

### 5.5 COPPA Compliance

- Only parents create accounts; toddlers interact with game content only
- Age verification gate is session-only (birth year NOT persisted)
- "Delete Account" triggers complete data purge (Firestore + Cloud Storage + Auth)
- No analytics tracking of child interactions
- No ad SDKs or third-party trackers
- Legal review by COPPA-specialized attorney required before app store submission

---

## 6. PRD Decisions (Resolved)

These items were originally TBD and were resolved during the architecture planning session:

1. **Phone number sign-in**: Deferred to V2. V1 supports Email + Facebook + Apple + Google
2. **"+" button age verification**: YES — the "+" button on Main Screen routes through Age Verification before navigating to Create Game
3. **Cancel Subscription button**: Included in Parent Controls. Links to native iOS/Android subscription management (Apple/Google handle actual cancellation)
4. **Image cropping UX**: Handled programmatically by expo-image-manipulator with center crop. No manual crop UI in V1
5. **Language list for V1**: English, Spanish, Portuguese, German, Chinese (5 languages)
6. **Language Selection UI**: Radio button list for all users. Free users see lock icons on non-English languages; tapping a locked language triggers Start Trial modal. Premium/Trial users can select any language freely
