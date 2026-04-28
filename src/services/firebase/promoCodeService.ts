import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';

const PROMO_CODES = 'promoCodes';
const USERS = 'users';

export type RedeemError = 'invalid' | 'used-up' | 'already-redeemed' | 'disabled' | 'unknown';

export class PromoCodeError extends Error {
  constructor(
    public reason: RedeemError,
    message?: string,
  ) {
    super(message ?? reason);
    this.name = 'PromoCodeError';
  }
}

const normalizeCode = (raw: string): string =>
  raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

/**
 * Atomically redeem a promo code for the given user.
 *
 * Reads `promoCodes/{code}`, validates status / capacity / first-time-redeem,
 * then writes the incremented counter + user-uid into the code doc AND flips
 * `subscriptionStatus`/`premiumViaCode` on the user profile in a single
 * Firestore transaction. The matching firestore.rules block enforces the
 * same invariants server-side so a manipulated client cannot grant itself
 * premium without consuming a real code slot.
 */
export const redeemCode = async (rawCode: string, userId: string): Promise<void> => {
  const code = normalizeCode(rawCode);
  if (!code) throw new PromoCodeError('invalid');

  const codeRef = doc(db, PROMO_CODES, code);
  const userRef = doc(db, USERS, userId);

  try {
    await runTransaction(db, async (tx) => {
      const codeSnap = await tx.get(codeRef);
      if (!codeSnap.exists()) throw new PromoCodeError('invalid');

      const data = codeSnap.data();
      if (data.status !== 'active') throw new PromoCodeError('disabled');

      const redeemedBy: string[] = Array.isArray(data.redeemedBy) ? data.redeemedBy : [];
      if (redeemedBy.includes(userId)) {
        throw new PromoCodeError('already-redeemed');
      }

      const max = typeof data.maxRedemptions === 'number' ? data.maxRedemptions : 0;
      const count = typeof data.redemptionsCount === 'number' ? data.redemptionsCount : 0;
      if (count >= max) throw new PromoCodeError('used-up');

      tx.update(codeRef, {
        redemptionsCount: count + 1,
        redeemedBy: [...redeemedBy, userId],
      });
      tx.update(userRef, {
        subscriptionStatus: 'premium',
        premiumViaCode: true,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof PromoCodeError) throw err;
    // Firestore rule rejections / race conditions surface here. Re-fetch
    // would tell us why, but we'd rather not chatter — return 'unknown'
    // so the modal shows a generic retry message.
    throw new PromoCodeError('unknown');
  }
};

export const messageForError = (reason: RedeemError): string => {
  switch (reason) {
    case 'invalid':
      return "We couldn't find that code. Double-check and try again.";
    case 'used-up':
      return 'This code has already been claimed by the maximum number of users.';
    case 'already-redeemed':
      return "You've already redeemed this code.";
    case 'disabled':
      return 'This code is no longer active.';
    case 'unknown':
    default:
      return 'Something went wrong. Please try again in a moment.';
  }
};
