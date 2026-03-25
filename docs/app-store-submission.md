# App Store Connect — Submission Checklist

Everything below is ready to copy-paste into App Store Connect.

---

## 1. Store Listing

### Category
- **Primary**: Education
- **Secondary**: Entertainment
- Do NOT select "Kids" category — it triggers strict COPPA/Families Policy requirements (no third-party analytics, no sign-in, etc.)

### Name (30 chars max)
```
BrightSprouts
```

### Subtitle (30 chars max)
```
Learning Games for Toddlers
```

### Promotional Text (170 chars max — can be updated without a new build)
```
Create your own learning games! Record your voice, add your photos, and watch your toddler learn new words through play. 14 game packs included.
```

### Description (4000 chars max)
```
BrightSprouts is the learning game you create. Designed for toddlers ages 1-4, it turns everyday moments into vocabulary-building fun through colorful image recognition games.

HOW IT WORKS
Pick a game pack — like Jungle Animals, Insects, or Vegetables — and your child taps the matching image on a 3x3 grid when prompted. Correct answers get a cheerful checkmark; wrong ones get a gentle nudge to try again. It's simple enough for tiny fingers and engaging enough to keep them coming back.

CREATE YOUR OWN GAMES
What makes BrightSprouts special is that YOU can build custom games using your own photos and voice recordings. Snap a picture of your family pet, record yourself saying its name, and your toddler plays a game starring the things they know and love.

14 BUILT-IN GAME PACKS
Get started right away with curated packs:
• Insects — ladybug, butterfly, bee, and more
• Jungle Animals — monkey, lion, elephant, giraffe
• Vegetables — broccoli, carrot, tomato, corn
• Fruits — apple, banana, strawberry, watermelon
• Sea Animals — dolphin, octopus, starfish, whale
• Farm Animals — cow, pig, chicken, horse
• Nature — tree, flower, sun, rainbow
• Vehicles — car, train, airplane, fire truck
• Numbers — learn to count from 1 to 9
• Alphabet — letters A through Z with phonics

MULTILINGUAL
Play in English, Spanish, Portuguese, German, or Chinese. Built-in text-to-speech pronounces each word so your child hears it correctly.

DESIGNED FOR LITTLE ONES
• Big, colorful tiles that are easy to tap
• Fun physics-based ball menu — drag and bounce!
• Gentle audio and visual feedback
• No ads, ever
• Parent controls behind age verification

FREE & PREMIUM
Free includes 6 game packs, 4-tile games, and 1 custom game. Premium unlocks all 14 packs, 6 and 9-tile games, unlimited custom games, and Family Sharing.

PRIVACY FIRST
We only collect what's needed to sync your games across devices. Photos and voice recordings stay on your device unless you choose to back them up. No tracking. No ads. See our privacy policy for details.
```

### Keywords (100 chars max, comma-separated)
```
toddler,learning,vocabulary,kids,preschool,education,flashcards,animals,alphabet,phonics,baby,game
```

### Support URL
```
https://www.brightsproutsapp.com/support
```

### Marketing URL (optional)
```
https://www.brightsproutsapp.com
```

### Privacy Policy URL
```
https://www.brightsproutsapp.com/privacy
```

---

## 2. Screenshots

### Required Sizes

| Device | Size (px) | Required? |
|--------|-----------|-----------|
| iPhone 6.7" (15 Pro Max) | 1290 x 2796 | Yes |
| iPhone 6.5" (14 Plus) | 1284 x 2778 | Yes |
| iPad Pro 12.9" (6th gen) | 2048 x 2732 | If supporting iPad |

### Recommended Screenshots (5-8 per size)

Capture these screens in order:

1. **Main Screen** — bouncing balls, colorful title, game packs visible
2. **Game Play (4 tiles)** — child-friendly grid with prompt showing
3. **Game Play (9 tiles)** — full grid, correct answer checkmark visible
4. **Create Game — Add Photos** — showing camera/photo picker
5. **Create Game — Record Voice** — showing recording interface
6. **Unlock Premium** — showing plan options and benefits
7. **Language Selection** — showing 5 language flags
8. **Main Screen with custom game** — showing a user-created game ball

### How to Capture
```bash
# Run on simulator for pixel-perfect sizes:
# iPhone 15 Pro Max simulator → 6.7" screenshots
# iPhone 14 Plus simulator → 6.5" screenshots

# Or use Fastlane Snapshot for automation
```

### Tips
- Use the simulator with demo data pre-loaded
- Take screenshots with a clean status bar (Simulator > Features > Toggle Appearance)
- No alpha/transparency in screenshots
- First screenshot is most important — it appears in search results

---

## 3. Age Rating Questionnaire

Answer these in App Store Connect under "Age Rating":

| Question | Answer |
|----------|--------|
| Cartoon or Fantasy Violence | None |
| Realistic Violence | None |
| Prolonged Graphic or Sadistic Realistic Violence | None |
| Profanity or Crude Humor | None |
| Mature/Suggestive Themes | None |
| Horror/Fear Themes | None |
| Medical/Treatment Information | None |
| Alcohol, Tobacco, or Drug Use or References | None |
| Simulated Gambling | None |
| Sexual Content or Nudity | None |
| Graphic Sexual Content and Nudity | None |
| Unrestricted Web Access | No |
| Gambling and Contests | No |

**Result**: Rated **4+**

Additional questions:
- Made for Kids: **No** (selecting Yes triggers Kids category rules)
- Contains ads: **No**

---

## 4. App Review Information

### Contact Information
```
First name: [Your first name]
Last name: [Your last name]
Phone: [Your phone number]
Email: [Your email]
```

### Review Notes (paste into "Notes" field)
```
BrightSprouts is a toddler learning app (ages 1-4) for vocabulary building through image recognition games.

PARENTAL CONTROLS (Guideline 1.3):
- All parent-only features are gated behind a math multiplication problem (e.g., "7 x 4 = ?") using numbers 3-9. Wrong answers generate a new problem.
- An ADDITIONAL math gate appears immediately before every purchase action (CONTINUE / CONTINUE WITH APPLE buttons). The purchase only executes after solving the problem correctly.
- Terms of Use and Privacy Policy are accessible as in-app modal overlays on the Unlock Premium screen. Tapping either link opens a scrollable bottom sheet with the full policy text rendered as native UI elements. There are NO external web links, NO Safari navigation, and NO WebViews. The same content is available at brightsproutsapp.com/terms and brightsproutsapp.com/privacy.
- Manage Subscription uses the native iOS App Store (itms-apps://) — not Safari.

TESTING THE APP:
- The app works without sign-in (anonymous-first). Just tap to enter from the main screen.
- Tap any ball on the main screen to start a bundled game.
- To test game creation: tap the "+" button (bottom-right corner), then follow the steps to add images and record voice cues.
- Parent Controls are behind the math gate (bottom-left corner) — solve the multiplication problem to proceed.

SUBSCRIPTION TESTING:
- Subscriptions: "brightsprouts_annual" ($47.99/yr) and "brightsprouts_monthly" ($4.99/mo)
- To test the purchase flow: tap the lock icon on a premium game ball → solve math gate → Unlock Premium screen → tap CONTINUE → solve second math gate → purchase executes.
- Restore Purchases is available on the Unlock Premium screen (no gate needed for restore).
- Manage Subscription opens the native iOS subscription management sheet.

SIGN-IN:
- Sign in with Apple is available during the premium upgrade flow or in Parent Controls.
- No account is required to use free features.

MICROPHONE:
- Microphone permission is requested only when recording a voice cue during custom game creation.

PHOTOS:
- Camera/photo library access is requested only when adding images to custom games.
```

### Demo Account
```
Not required — app works without sign-in (anonymous-first onboarding).
```

---

## 5. Privacy Nutrition Labels

Fill out in App Store Connect > App Privacy.

### Data Collected

| Data Type | Collected? | Linked to Identity? | Used for Tracking? | Purpose |
|-----------|-----------|--------------------|--------------------|---------|
| Contact Info — Email | Yes | Yes | No | App Functionality (account via Apple Sign In) |
| User Content — Photos | Yes | No | No | App Functionality (custom game images — stored on device, optionally synced) |
| User Content — Audio | Yes | No | No | App Functionality (voice cue recordings — stored on device, optionally synced) |
| Identifiers — User ID | Yes | Yes | No | App Functionality (Firebase Auth UID for cloud sync) |
| Usage Data — Product Interaction | Yes | No | No | App Functionality (subscription status) |

### Data NOT Collected
- Location
- Financial info (payments handled by Apple)
- Health & fitness
- Browsing history
- Search history
- Diagnostics
- Contacts
- Sensitive info

### Third-Party SDKs Declared
- Firebase Authentication (Google LLC) — user account management
- Firebase Firestore (Google LLC) — cloud game data sync
- StoreKit (Apple) — in-app purchases (not third-party)

---

## 6. Subscription Metadata

Fill out in App Store Connect > Subscriptions > [subscription group].

### Subscription Group Name
```
BrightSprouts Premium
```

### Annual Plan

| Field | Value |
|-------|-------|
| Product ID | `brightsprouts_annual` |
| Reference Name | BrightSprouts Annual |
| Display Name | Annual |
| Description | Unlock all 14 game packs, 6 and 9-tile games, unlimited custom games, and Family Sharing. Billed annually. |
| Price | $47.99 / year |

### Monthly Plan

| Field | Value |
|-------|-------|
| Product ID | `brightsprouts_monthly` |
| Reference Name | BrightSprouts Monthly |
| Display Name | Monthly |
| Description | Unlock all 14 game packs, 6 and 9-tile games, unlimited custom games, and Family Sharing. Billed monthly. |
| Price | $4.99 / month |

### Review Screenshot (for each subscription)
Take a screenshot of the **Unlock Premium** screen showing:
- The three benefit items (all packs, more tiles, unlimited custom games)
- Both plan cards with prices visible
- The "Continue with Apple" button

This screenshot is shown only to App Review — not to users.

---

## 7. Production Build & Submit

```bash
# Build for iOS
eas build --profile production --platform ios

# After build completes, submit to App Store Connect
eas submit --platform ios

# Or build and submit in one step
eas build --profile production --platform ios --auto-submit
```

After submitting:
1. Go to App Store Connect
2. Select the build under "Build" in your app version
3. Fill in all metadata from sections 1-6 above
4. Click "Submit for Review"

---

## 8. expo-av Plugin

**Fixed**: Added `expo-av` plugin to `app.json` with microphone permission string.

The plugin ensures proper audio session configuration in production builds. Previously the microphone permission was set manually in `infoPlist` (still there as a fallback), but the plugin is the canonical way to configure it.

---

## Pre-Submission Sanity Check

- [ ] All metadata filled in App Store Connect
- [ ] Screenshots uploaded for 6.7" and 6.5"
- [ ] Age rating questionnaire completed
- [ ] App Privacy / nutrition labels filled out
- [ ] Subscription display names + descriptions set
- [ ] Subscription review screenshots uploaded
- [ ] Support URL reachable
- [ ] Privacy Policy URL reachable
- [ ] Production build uploaded and selected
- [ ] Review notes added
- [ ] "Manage Subscription" deep link works
- [ ] "Restore Purchases" works
- [ ] Sign in with Apple works
- [ ] Test all game packs load correctly
- [ ] Test custom game creation flow end-to-end
