import Purchases, {
  type CustomerInfo,
  type PurchasesOfferings,
  type PurchasesPackage,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';

const IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS || '';
const ANDROID_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID || '';

const PREMIUM_ENTITLEMENT = 'premium';

let initialized = false;

export const isInitialized = (): boolean => initialized;

export const initialize = async (userId?: string): Promise<void> => {
  if (initialized) return;

  const apiKey = Platform.OS === 'ios' ? IOS_API_KEY : ANDROID_API_KEY;
  // Skip if no key or if using a test key in a production build
  if (!apiKey || apiKey.startsWith('test_')) return;

  Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey, appUserID: userId || undefined });
  initialized = true;
};

export const getOfferings = async (): Promise<PurchasesOfferings | null> => {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings;
  } catch {
    return null;
  }
};

export const purchasePackage = async (
  pkg: PurchasesPackage,
): Promise<CustomerInfo> => {
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return customerInfo;
};

export const restorePurchases = async (): Promise<CustomerInfo> => {
  const customerInfo = await Purchases.restorePurchases();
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
  try {
    await Purchases.logIn(userId);
  } catch {
    // Non-critical — user may not have RevenueCat account yet
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await Purchases.logOut();
  } catch {
    // Non-critical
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
