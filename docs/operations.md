# Operations

## Feedback & Pack Request Email Notifications

Firestore `feedback/{id}` and `pack-requests/{id}` document creations fan out to email via Cloud Functions + Resend. Owner inbox: `garrett@lauringson.com`.

### One-time setup

1. **Upgrade Firebase project to Blaze plan** — Cloud Functions require it.
   https://console.firebase.google.com/project/_/usage/details
   Set a budget alert (e.g. $10/month) to catch runaway spend.

2. **Create Resend account + verify sending domain** — https://resend.com
   - Add domain `brightsproutsapp.com`
   - Add the TXT/MX/CNAME records Resend provides to Vercel DNS (or wherever the domain's DNS lives)
   - Wait for verification (usually <10min, can be up to 72h)
   - Create an API key scoped to "Full access" or "Sending access"

3. **Store the API key as a Firebase secret**:
   ```
   cd firebase
   firebase functions:secrets:set RESEND_API_KEY
   # Paste the key when prompted
   ```

4. **Deploy**:
   ```
   cd firebase
   firebase deploy --only functions:onFeedbackSubmitted,functions:onPackRequestSubmitted
   ```
   Or deploy everything: `firebase deploy --only functions`.

5. **Deploy Firestore rules** (pack-requests collection got a new rule):
   ```
   firebase deploy --only firestore:rules
   ```

### Verification

Submit feedback from a TestFlight/Play build. Within ~30s:
- Email arrives at `garrett@lauringson.com` with subject `[BrightSprouts] N/5 (****-) feedback from ios`
- Body contains rating, platform, userId, user email (if authed), message
- Reply-to is set to the user's email (if available) so you can reply directly

Check function logs:
```
firebase functions:log --only onFeedbackSubmitted
firebase functions:log --only onPackRequestSubmitted
```

### Secret rotation

1. Create new key in Resend dashboard
2. `firebase functions:secrets:set RESEND_API_KEY` (paste new key — this creates a new version)
3. `firebase deploy --only functions:onFeedbackSubmitted,functions:onPackRequestSubmitted`
4. Destroy old Resend key after confirming new one works

### Guardrails built in

- **Rate limit**: max 5 emails/hour/user. Excess submissions are still stored in Firestore but skip the email. Logged as `Rate limit hit for {userId}`.
- **Input validation**: rating 1–5, message ≤2000 chars, platform ∈ {ios, android}. Invalid docs are logged and dropped (no email).
- **Header injection protection**: subject line strips CR/LF and caps at 200 chars.
- **Plain-text only**: no HTML, so any hostile content in the message body renders inert.
- **Cost cap**: `maxInstances: 10`, `timeoutSeconds: 30`, `memory: 256MiB` per function.

## Release Blockers (required before public App/Play release)

### 1. Fill in Apple Team ID

The AASA file uses a placeholder. Before deep links will validate:

```
brightsprouts_website/public/.well-known/apple-app-site-association
  -> replace APPLE_TEAM_ID with your 10-char Team ID
```

Find it at https://developer.apple.com/account → Membership → Team ID.
After editing, redeploy the website.

### 2. Fill in Android SHA-256 fingerprint

```
brightsprouts_website/public/.well-known/assetlinks.json
  -> replace ANDROID_SHA256_FINGERPRINT with Play App Signing fingerprint
```

Find it in Google Play Console → your app → Setup → App integrity → App
signing → SHA-256 certificate fingerprint. Copy the colon-separated 64-char
hex string. Redeploy website after editing.

### 3. Enable Cloud Vision API on the Firebase project

The moderation function (`onSharedPackCreated`) calls Cloud Vision SafeSearch.
Enable the API:

```
gcloud services enable vision.googleapis.com --project=<your-firebase-project>
```

Or via the GCP console: APIs & Services → enable "Cloud Vision API". The
default Firebase Functions service account already has permission to call
Cloud Vision when the API is enabled.

### 4. Deploy functions and rules together

```
cd firebase
firebase deploy --only firestore:rules,functions
```

Deploys the new `onSharedPackCreated` (moderation) and updated
`onAccountDeleted` (cascade) along with feedback, pack-request, and report
email functions.

### 5. Verify universal links

After website + AASA are deployed:

- iOS: `xcrun simctl openurl booted https://www.brightsproutsapp.com/share/ABCD1234EFGH`
  should open the app and land on `SharedPackPreview`. If it opens Safari
  instead, AASA is wrong (wrong Team ID, wrong Content-Type, etc).
- Android: with a TestFlight-equivalent build installed, send yourself the
  URL and tap it. Should route into the app. Run `adb shell pm get-app-links com.brightsprouts.app`
  to check `autoVerify` status.

## Premium Pack Sharing (sub-phase a)

Premium users can share custom game packs by generating a 12-character share code. Other parents enter the code (Parent Controls → Add Shared Pack) to preview and import the pack. Free recipients hit the paywall first.

### What's shipped vs deferred

- ✅ Share creation (EditMyGames → share icon)
- ✅ In-app receive via share code (Parent Controls → Add Shared Pack)
- ✅ Manage/revoke shares (Parent Controls → My Shared Packs, premium only)
- ✅ Report button + Block Creator on preview (Apple Guideline 1.2 foundation)
- ✅ Cloud Function emails you on any report
- ✅ Imported packs are read-only, don't count against free-tier limit
- ✅ Hard-revoke enforced via Firestore rules (revoked shares look "not found")
- ⏳ Deep linking (universal links / app links) — sub-phase b
- ⏳ Website `/share/[code]` landing page — sub-phase b
- ⏳ Cloud Vision SafeSearch image moderation — release blocker for App Store
- ⏳ Account deletion cascade (cleanup owner's shares when they delete account) — release blocker
- ⏳ Terms of Use UGC clause update — release blocker

### Deployment

Deploy Firestore rules AND the new report function together:

```
cd firebase
firebase deploy --only firestore:rules,functions:onReportedShareSubmitted
```

Same Resend API key as feedback emails — no new secret needed.

### Share-code security

- 12 chars drawn from a 31-char alphabet (no 0/O/1/I/L) → ~59 bits of entropy. Not guessable.
- Firestore rules expose `get` only, never `list` — no enumeration possible.
- Revoke sets `revokedAt`. Preview screen refuses to load packs with a set `revokedAt`.

### Known limitations (v0)

- Share links render HTTPS URLs at `brightsproutsapp.com/share/...` but the site doesn't yet redirect into the app. Recipients must manually enter the code in the app until sub-phase b ships.
- Tile images are served via Firebase Storage download URLs pointing at the owner's `users/{ownerId}/games/{gameId}/**` path. These URLs carry long-lived access tokens — revoke stops the *preview* but anyone who already imported keeps working (and URL tokens remain valid). If the owner deletes their account, imported packs will break. Document this in the Terms of Use.

## Rating Prompt

The RatingPromptModal triggers after a user's 3rd completed game. ≥4★ → native App Store / Play Store review. <4★ → FeedbackModal (funnels to the email pipeline above).

### Configuration

- iOS App Store ID `6759236660` is hardcoded in `src/modals/RatingPromptModal.tsx` (IOS_APP_STORE_ID). Update there if the listing is ever replaced.
- Android uses `market://details?id=com.brightsprouts.app` automatically.
- Primary path is `StoreReview.requestReview()` (native sheet, iOS rate-limits to ~3 prompts/year). URL fallback only runs if the native API is unavailable or fails.

### Verification

- Fresh install → complete 2 games → no prompt.
- Complete 3rd game → tap Go Home → RatingPromptModal appears over MainScreen.
- Tap 5★ → Continue → "Rate on App Store" → native review sheet (real device only).
- Reinstall app, complete 1 game → no prompt (cloud-synced `hasPromptedForReview`).

### Costs at launch scale

- Cloud Functions invocations: ~free under 2M/month
- Resend: free tier 100 emails/day, 3000/month. Upgrade to $20/mo for 50k/month if needed.
- Estimated total: ~$0–5/month until user base grows.
