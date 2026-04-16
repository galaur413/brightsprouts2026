# Operations

## Feedback & Pack Request Email Notifications

Firestore `feedback/{id}` and `pack-requests/{id}` document creations fan out to email via Cloud Functions + Resend. Owner inbox: `garrett@lauringson.com`.

### One-time setup

1. **Upgrade Firebase project to Blaze plan** — Cloud Functions require it.
   https://console.firebase.google.com/project/_/usage/details
   Set a budget alert (e.g. $10/month) to catch runaway spend.

2. **Generate a Gmail App Password** (sends from `garrett@lauringson.com`):
   - Enable 2-Step Verification if not already: https://myaccount.google.com/security
   - Create an App Password: https://myaccount.google.com/apppasswords
     - App: "Mail", Device: "Firebase Functions" (any label works)
     - Google returns a 16-char password, space-separated. Copy WITHOUT spaces.

3. **Add the `support@brightsproutsapp.com` alias to Gmail "Send mail as"** (prerequisite for emails to appear from the alias rather than `garrett@lauringson.com`):
   - Gmail → Settings (gear) → See all settings → Accounts and Import → Send mail as → Add another email address
   - Enter `support@brightsproutsapp.com`, uncheck "Treat as an alias" if using a separate SMTP, but for a simple Google Workspace alias leave it checked
   - Google sends a verification email to that address; click the link
   - Without this step, Gmail silently rewrites the From header back to `garrett@lauringson.com`

4. **Store credentials as Firebase secrets**:
   ```
   cd firebase
   firebase functions:secrets:set GMAIL_USER
   # Paste: garrett@lauringson.com
   firebase functions:secrets:set GMAIL_APP_PASSWORD
   # Paste the 16-char app password (no spaces)
   firebase functions:secrets:set GMAIL_SEND_AS
   # Paste: support@brightsproutsapp.com  (leave empty to fall back to GMAIL_USER)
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

1. Revoke old App Password at https://myaccount.google.com/apppasswords
2. Create a new App Password, copy the 16-char string
3. `firebase functions:secrets:set GMAIL_APP_PASSWORD` (paste new value)
4. `firebase deploy --only functions`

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
- Gmail SMTP: free up to 500 sends/day for standard Gmail. Well above expected feedback + moderation volume.
- Estimated total: ~$0–2/month for Cloud Functions egress until user base grows.

### Gmail sending caveats

- All outbound mail appears as if sent from `garrett@lauringson.com` (that's the authenticated Gmail account). The Reply-To header is set to the submitting user's email where possible so replies route correctly.
- If Gmail flags the sending pattern as suspicious (rare with App Passwords), monitor `firebase functions:log` for `Invalid login` errors and regenerate the App Password.
- Do NOT send to large numbers of external recipients from this pipeline — it's intended for owner (`garrett@lauringson.com`) notifications only.
