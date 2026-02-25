import Purchases, {
  type CustomerInfo,
  type PurchasesOfferings,
  type PurchasesPackage,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';
import { debugLog } from '../../utils/debugLog';

const IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS || '';
const ANDROID_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID || '';

const TAG = '[RC]';
const PREMIUM_ENTITLEMENT = 'premium';

let initialized = false;

export const isInitialized = (): boolean => initialized;

export const initialize = async (userId?: string): Promise<void> => {
  if (initialized) {
    debugLog.info(TAG, 'Already initialized, skipping');
    return;
  }

  const apiKey = Platform.OS === 'ios' ? IOS_API_KEY : ANDROID_API_KEY;
  if (!apiKey) {
    debugLog.warn(TAG, 'No API key found for', Platform.OS, '— skipping init');
    return;
  }

  debugLog.info(TAG, 'Configuring SDK for', Platform.OS, userId ? `(user: ${userId})` : '(anonymous)');
  Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey, appUserID: userId || undefined });
  initialized = true;
  debugLog.info(TAG, 'Initialized successfully');
};

export const getOfferings = async (): Promise<PurchasesOfferings | null> => {
  debugLog.info(TAG, 'Fetching offerings...');
  try {
    const offerings = await Purchases.getOfferings();
    const pkgCount = offerings?.current?.availablePackages?.length ?? 0;
    debugLog.info(TAG, 'Offerings loaded:', pkgCount, 'packages available');
    return offerings;
  } catch (e) {
    debugLog.warn(TAG, 'getOfferings failed:', e);
    return null;
  }
};

export const purchasePackage = async (
  pkg: PurchasesPackage,
): Promise<CustomerInfo> => {
  if (!initialized) {
    debugLog.error(TAG, 'purchasePackage called before init!');
    throw new Error('RevenueCat not initialized');
  }
  debugLog.info(TAG, 'Purchasing package:', pkg.identifier);
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  debugLog.info(TAG, 'Purchase complete, entitlements:', Object.keys(customerInfo.entitlements.active));
  return customerInfo;
};

export const restorePurchases = async (): Promise<CustomerInfo> => {
  debugLog.info(TAG, 'Restoring purchases...');
  const customerInfo = await Purchases.restorePurchases();
  debugLog.info(TAG, 'Restore complete, entitlements:', Object.keys(customerInfo.entitlements.active));
  return customerInfo;
};

export const getCustomerInfo = async (): Promise<CustomerInfo> => {
  return Purchases.getCustomerInfo();
};

export const isPremium = (info: CustomerInfo): boolean => {
  return (
    info.entitlements.active[PREMIUM_ENTITLEMENT] !== undefined
  );
};

export const loginUser = async (userId: string): Promise<void> => {
  debugLog.info(TAG, 'loginUser:', userId);
  try {
    await Purchases.logIn(userId);
    debugLog.info(TAG, 'loginUser success');
  } catch (e) {
    debugLog.warn(TAG, 'loginUser failed:', e);
  }
};

export const logoutUser = async (): Promise<void> => {
  debugLog.info(TAG, 'logoutUser');
  try {
    await Purchases.logOut();
    debugLog.info(TAG, 'logoutUser success');
  } catch (e) {
    debugLog.warn(TAG, 'logoutUser failed:', e);
  }
};

export const addCustomerInfoListener = (
  listener: (info: CustomerInfo) => void,
): (() => void) => {
  Purchases.addCustomerInfoUpdateListener(listener);
  // RevenueCat SDK doesn't return an unsubscribe — we track it manually
  return () => {
    Purchases.removeCustomerInfoUpdateListener(listener);
  };
};
