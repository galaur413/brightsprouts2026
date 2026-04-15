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
