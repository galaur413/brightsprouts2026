/**
 * IAP Service — wraps react-native-iap with lazy loading.
 *
 * react-native-iap v14 uses Nitro Modules which require native code compiled
 * into the app binary. Top-level imports crash in Expo Go / simulator where
 * the native module isn't available. All imports are deferred to `initialize()`
 * so the rest of the app works normally without IAP in dev.
 */
import { Platform, Linking } from 'react-native';
import { debugLog } from '../../utils/debugLog';

const TAG = '[IAP]';

// Product IDs matching App Store Connect
const PRODUCT_IDS = ['brightsprouts_monthly', 'brightsprouts_annual'] as const;

// Types re-exported for consumers (safe — type-only imports are erased at runtime)
export type { ProductCommon as IAPProduct } from 'react-native-iap';
export type { Purchase, PurchaseError } from 'react-native-iap';

// Lazily-loaded IAP module reference
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let IAP: typeof import('react-native-iap') | null = null;
let connected = false;
let nativeAvailable = true;

const getIAP = () => {
  if (IAP) return IAP;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    IAP = require('react-native-iap');
    return IAP;
  } catch {
    nativeAvailable = false;
    debugLog.warn(TAG, 'Native IAP module not available (Expo Go / simulator)');
    return null;
  }
};

export const isInitialized = (): boolean => connected;

export const initialize = async (): Promise<void> => {
  if (connected) {
    debugLog.info(TAG, 'Already connected, skipping');
    return;
  }
  const iap = getIAP();
  if (!iap) return;

  try {
    debugLog.info(TAG, 'Connecting to store...');
    await iap.initConnection();
    connected = true;
    debugLog.info(TAG, 'Connected successfully');
  } catch (e) {
    debugLog.warn(TAG, 'initConnection failed:', e);
  }
};

export const fetchSubscriptionProducts = async (): Promise<{
  annual: import('react-native-iap').ProductCommon | null;
  monthly: import('react-native-iap').ProductCommon | null;
}> => {
  const iap = getIAP();
  if (!iap || !connected) return { annual: null, monthly: null };

  debugLog.info(TAG, 'Fetching subscription products...');
  try {
    const products = await iap.fetchProducts({ skus: [...PRODUCT_IDS], type: 'subs' });
    const all = products ?? [];
    const annual = all.find((p) => p.id === 'brightsprouts_annual') ?? null;
    const monthly = all.find((p) => p.id === 'brightsprouts_monthly') ?? null;
    debugLog.info(TAG, 'Products loaded — annual:', !!annual, 'monthly:', !!monthly);
    return { annual, monthly };
  } catch (e) {
    debugLog.warn(TAG, 'fetchProducts failed:', e);
    return { annual: null, monthly: null };
  }
};

export const purchaseProduct = async (sku: string): Promise<void> => {
  const iap = getIAP();
  if (!iap || !connected) throw new Error('Store not connected');

  debugLog.info(TAG, 'Requesting subscription purchase for:', sku);
  const request =
    Platform.OS === 'ios'
      ? { apple: { sku } }
      : { google: { skus: [sku] } };
  await iap.requestPurchase({ request, type: 'subs' });
};

export const restorePurchases = async (): Promise<boolean> => {
  const iap = getIAP();
  if (!iap || !connected) return false;

  debugLog.info(TAG, 'Restoring purchases...');
  try {
    const purchases = await iap.getAvailablePurchases();
    const hasPremium = purchases.some((p) =>
      PRODUCT_IDS.includes(p.productId as typeof PRODUCT_IDS[number]),
    );
    debugLog.info(TAG, 'Restored', purchases.length, 'purchases, premium:', hasPremium);
    return hasPremium;
  } catch (e) {
    debugLog.warn(TAG, 'restorePurchases failed:', e);
    throw e;
  }
};

export const checkCurrentPremiumStatus = async (): Promise<boolean> => {
  const iap = getIAP();
  if (!iap || !connected) return false;

  try {
    const purchases = await iap.getAvailablePurchases();
    return purchases.some((p) =>
      PRODUCT_IDS.includes(p.productId as typeof PRODUCT_IDS[number]),
    );
  } catch {
    return false;
  }
};

export const finishPurchaseTransaction = async (
  purchase: import('react-native-iap').Purchase,
): Promise<void> => {
  const iap = getIAP();
  if (!iap) return;

  try {
    await iap.finishTransaction({ purchase, isConsumable: false });
    debugLog.info(TAG, 'Transaction finished for:', purchase.productId);
  } catch (e) {
    debugLog.warn(TAG, 'finishTransaction failed:', e);
  }
};

export const isUserCancellation = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const iap = getIAP();
  if (!iap) return false;
  const e = error as import('react-native-iap').PurchaseError;
  return e.code === iap.ErrorCode.UserCancelled;
};

export const addPurchaseListener = (
  onPurchase: (purchase: import('react-native-iap').Purchase) => void,
  onError?: (error: import('react-native-iap').PurchaseError) => void,
): (() => void) => {
  const iap = getIAP();
  if (!iap) return () => {};

  const updateSub = iap.purchaseUpdatedListener(onPurchase);
  const errorSub = iap.purchaseErrorListener((error) => {
    debugLog.warn(TAG, 'Purchase error:', error.code, error.message);
    onError?.(error);
  });
  return () => {
    updateSub.remove();
    errorSub.remove();
  };
};

/**
 * Wraps a purchase in a Promise that resolves via listeners.
 * Registers scoped purchaseUpdated / purchaseError listeners, calls
 * `purchaseProduct`, and waits up to 60 s for the result.
 */
export const executePurchase = (productId: string): Promise<void> => {
  const iap = getIAP();
  if (!iap || !connected) return Promise.reject(new Error('Store not connected'));

  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('Purchase timed out. Please try again.'));
    }, 60_000);

    const unsubUpdate = iap.purchaseUpdatedListener(
      async (purchase: import('react-native-iap').Purchase) => {
        if (purchase.productId !== productId) return;
        cleanup();
        await finishPurchaseTransaction(purchase);
        resolve();
      },
    );

    const unsubError = iap.purchaseErrorListener((error) => {
      cleanup();
      if (isUserCancellation(error)) {
        reject(Object.assign(new Error('Cancelled'), { userCancelled: true }));
      } else {
        reject(new Error(error.message ?? 'Purchase failed'));
      }
    });

    const cleanup = () => {
      clearTimeout(timeout);
      unsubUpdate.remove();
      unsubError.remove();
    };

    // Fire purchase AFTER listeners are registered
    purchaseProduct(productId).catch((e) => {
      cleanup();
      reject(e);
    });
  });
};

export const showManageSubscriptions = async (): Promise<void> => {
  if (Platform.OS === 'ios') {
    await Linking.openURL('itms-apps://apps.apple.com/account/subscriptions');
  } else {
    await Linking.openURL('https://play.google.com/store/account/subscriptions');
  }
};

export const teardown = async (): Promise<void> => {
  if (!connected) return;
  const iap = getIAP();
  if (!iap) return;
  await iap.endConnection();
  connected = false;
};
