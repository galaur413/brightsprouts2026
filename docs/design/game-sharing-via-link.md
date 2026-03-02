# Game Sharing via Link

## Problem

Apple Family Sharing covers subscription access but not custom game content. There is no App Store API to discover who is in a user's family group, so we cannot automatically sync custom games between family members. Parents who create games on one device have no way to share them with a partner's device or a child's iPad.

## Chosen Approach: Share Link / Code

The simplest solution that avoids family group management entirely. The creator generates a shareable link or code; the recipient opens it to import the game. No account relationships, no real-time sync — just a one-time copy.

## User Flow

1. **Creator** opens a custom game in My Games and taps **Share**
2. App serializes the game and uploads assets to Firebase Storage
3. A shareable Firestore document is created at `shared-games/{shareId}`
4. Creator receives a link (e.g. `https://brightsprouts.app/share/{shareId}`) or a short code
5. **Recipient** opens the link (deep link into app) or enters the code manually
6. App fetches the shared document, downloads assets to local storage
7. Game is added to the recipient's local `gameStore` as a new custom game

## Data Model

### Shared Game Document (`shared-games/{shareId}`)

```typescript
interface SharedGame {
  shareId: string;           // Auto-generated unique ID
  createdBy: string;         // Firebase UID of creator
  createdAt: Timestamp;
  expiresAt: Timestamp;      // createdAt + 7 days
  gameName: string;
  tileCount: number;         // 4, 6, or 9
  tiles: SharedTile[];
}

interface SharedTile {
  index: number;
  label: string;
  imageUrl: string;          // Firebase Storage HTTPS URL
  audioUrl: string;          // Firebase Storage HTTPS URL
}
```

### What Gets Shared

| Field | Source | Notes |
|-------|--------|-------|
| Game name | `customGame.name` | |
| Tile count | `customGame.tileCount` | |
| Tile labels | `tile.label` | |
| Tile images | Uploaded to Storage | Local file URIs converted to downloadable URLs |
| Tile audio | Uploaded to Storage | Local recordings converted to downloadable URLs |

### What Does NOT Get Shared

- Game ID (recipient gets a new one)
- Creator's user profile
- Play history or statistics

## Technical Considerations

### Export (Creator Side)

1. For each tile, upload local image and audio files to Firebase Storage under `shared-games/{shareId}/`
2. Create the `shared-games/{shareId}` Firestore document with the HTTPS download URLs
3. Generate the share link using the `shareId`
4. Present via `Share.share()` (iOS share sheet) or display a copyable code

### Import (Recipient Side)

1. Deep link opens app → navigate to an import screen
2. Fetch `shared-games/{shareId}` from Firestore
3. Check `expiresAt` — reject if expired
4. Download each tile's image and audio to `documentDirectory` (local persistence)
5. Create a new game in `gameStore` with local file URIs
6. Navigate to My Games

### Deep Linking

- Use Expo Linking / universal links
- URL pattern: `https://brightsprouts.app/share/{shareId}`
- Fallback: manual code entry for users who can't open links directly
- Requires Apple App Site Association (AASA) file hosted on the domain

### Asset Handling

- Images and audio are uploaded to Firebase Storage as part of the share export
- Premium users already have assets in Storage (from cloud sync) — can reuse those URLs
- Free users' assets exist only locally — must upload during the share flow
- Downloaded assets on recipient side are saved to `documentDirectory` for persistence (same pattern as audio recording fix)

### Expiration

- Shared links expire after **7 days** to limit Storage costs
- `expiresAt` field checked on import; expired docs rejected with friendly message
- Cloud Function (or scheduled job) cleans up expired docs and their Storage files

### Security Rules

- Only authenticated users can create shared games
- Anyone with the `shareId` can read the shared document (security through obscurity of the ID)
- Storage files under `shared-games/{shareId}/` are publicly readable but only writable by the creator
- Rate limit: max 10 shares per user per day (prevent abuse)

## Scope and Limitations

- **One-way copy**: the recipient gets a snapshot of the game at share time
- **No propagation**: edits by the creator after sharing do not update the recipient's copy
- **No revocation**: once imported, the game cannot be remotely deleted from the recipient's device
- **Recipient storage**: imported games are local-only unless the recipient has premium (then they sync to their own Firestore)
- **Platform-agnostic**: works across iOS and Android since it uses Firebase + standard URLs

## Future Extensions

- **Manual family groups**: let users create a "family" and see each other's game libraries
- **Real-time shared library**: games stay in sync across the family group (requires Firestore listeners + conflict resolution)
- **Classroom sharing**: teachers share packs with a class code (many recipients)
- **QR code sharing**: generate a QR code instead of a text link for in-person sharing
