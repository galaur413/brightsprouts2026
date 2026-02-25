import Purchases, {
  type CustomerInfo,
  type PurchasesOfferings,
  type PurchasesPackage,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';

const IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS || '';
const ANDROID_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID || '';

const TAG = '[RevenueCat]';
const PREMIUM_ENTITLEMENT = 'premium';

let initialized = false;

export const isInitialized = (): boolean => initialized;

export const initialize = async (userId?: string): Promise<void> => {
  if (initialized) {
    console.log(TAG, 'Already initialized, skipping');
    return;
  }

  const apiKey = Platform.OS === 'ios' ? IOS_API_KEY : ANDROID_API_KEY;
  if (!apiKey) {
    console.warn(TAG, 'No API key found for', Platform.OS, '— skipping init');
    return;
  }

  console.log(TAG, 'Configuring SDK for', Platform.OS, userId ? `(user: ${userId})` : '(anonymous)');
  Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey, appUserID: userId || undefined });
  initialized = true;
  console.log(TAG, 'Initialized successfully');
};

export const getOfferings = async (): Promise<PurchasesOfferings | null> => {
  console.log(TAG, 'Fetching offerings...');
  try {
    const offerings = await Purchases.getOfferings();
    const pkgCount = offerings?.current?.availablePackages?.length ?? 0;
    console.log(TAG, 'Offerings loaded:', pkgCount, 'packages available');
    return offerings;
  } catch (e) {
    console.warn(TAG, 'getOfferings failed:', e);
    return null;
  }
};

export const purchasePackage = async (
  pkg: PurchasesPackage,
): Promise<CustomerInfo> => {
  if (!initialized) {
    console.error(TAG, 'purchasePackage called before init!');
    throw new Error('RevenueCat not initialized');
  }
  console.log(TAG, 'Purchasing package:', pkg.identifier);
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  console.log(TAG, 'Purchase complete, entitlements:', Object.keys(customerInfo.entitlements.active));
  return customerInfo;
};

export const restorePurchases = async (): Promise<CustomerInfo> => {
  console.log(TAG, 'Restoring purchases...');
  const customerInfo = await Purchases.restorePurchases();
  console.log(TAG, 'Restore complete, entitlements:', Object.keys(customerInfo.entitlements.active));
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
  console.log(TAG, 'loginUser:', userId);
  try {
    await Purchases.logIn(userId);
    console.log(TAG, 'loginUser success');
  } catch (e) {
    console.warn(TAG, 'loginUser failed:', e);
  }
};

export const logoutUser = async (): Promise<void> => {
  console.log(TAG, 'logoutUser');
  try {
    await Purchases.logOut();
    console.log(TAG, 'logoutUser success');
  } catch (e) {
    console.warn(TAG, 'logoutUser failed:', e);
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
