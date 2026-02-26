import {
  initConnection,
  endConnection,
  fetchProducts,
  requestPurchase,
  getAvailablePurchases,
  finishTransaction,
  purchaseUpdatedListener,
  purchaseErrorListener,
  ErrorCode,
  type ProductCommon,
  type Purchase,
  type PurchaseError,
} from 'react-native-iap';
import { debugLog } from '../../utils/debugLog';

const TAG = '[IAP]';

// Product IDs matching App Store Connect
const PRODUCT_IDS = ['brightsprouts_monthly', 'brightsprouts_annual'] as const;

export type IAPProduct = ProductCommon;

let connected = false;

export const isInitialized = (): boolean => connected;

export const initialize = async (): Promise<void> => {
  if (connected) {
    debugLog.info(TAG, 'Already connected, skipping');
    return;
  }
  try {
    debugLog.info(TAG, 'Connecting to store...');
    await initConnection();
    connected = true;
    debugLog.info(TAG, 'Connected successfully');
  } catch (e) {
    debugLog.warn(TAG, 'initConnection failed:', e);
  }
};

export const fetchSubscriptionProducts = async (): Promise<{
  annual: IAPProduct | null;
  monthly: IAPProduct | null;
}> => {
  debugLog.info(TAG, 'Fetching subscription products...');
  try {
    const products = await fetchProducts({ skus: [...PRODUCT_IDS] });
    const all = products ?? [];
    const annual: IAPProduct | null = all.find((p) => p.id === 'brightsprouts_annual') ?? null;
    const monthly: IAPProduct | null = all.find((p) => p.id === 'brightsprouts_monthly') ?? null;
    debugLog.info(TAG, 'Products loaded — annual:', !!annual, 'monthly:', !!monthly);
    return { annual, monthly };
  } catch (e) {
    debugLog.warn(TAG, 'fetchProducts failed:', e);
    return { annual: null, monthly: null };
  }
};

export const purchaseProduct = async (sku: string): Promise<void> => {
  if (!connected) {
    throw new Error('Store not connected');
  }
  debugLog.info(TAG, 'Requesting subscription purchase for:', sku);
  await requestPurchase({
    request: { apple: { sku } },
    type: 'subs',
  });
};

export const restorePurchases = async (): Promise<boolean> => {
  debugLog.info(TAG, 'Restoring purchases...');
  try {
    const purchases = await getAvailablePurchases();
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
  try {
    const purchases = await getAvailablePurchases();
    return purchases.some((p) =>
      PRODUCT_IDS.includes(p.productId as typeof PRODUCT_IDS[number]),
    );
  } catch {
    return false;
  }
};

export const finishPurchaseTransaction = async (purchase: Purchase): Promise<void> => {
  try {
    await finishTransaction({ purchase, isConsumable: false });
    debugLog.info(TAG, 'Transaction finished for:', purchase.productId);
  } catch (e) {
    debugLog.warn(TAG, 'finishTransaction failed:', e);
  }
};

export const isUserCancellation = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const e = error as PurchaseError;
  return e.code === ErrorCode.UserCancelled;
};

export const addPurchaseListener = (
  onPurchase: (purchase: Purchase) => void,
  onError?: (error: PurchaseError) => void,
): (() => void) => {
  const updateSub = purchaseUpdatedListener(onPurchase);
  const errorSub = purchaseErrorListener((error) => {
    debugLog.warn(TAG, 'Purchase error:', error.code, error.message);
    onError?.(error);
  });
  return () => {
    updateSub.remove();
    errorSub.remove();
  };
};

export const teardown = async (): Promise<void> => {
  if (!connected) return;
  await endConnection();
  connected = false;
};
