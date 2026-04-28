export type AuthProvider = 'email' | 'google' | 'apple' | 'facebook';
export type SubscriptionStatus = 'free' | 'trial' | 'premium' | 'expired';
export type SupportedLanguage = 'en' | 'es' | 'pt' | 'de' | 'zh';
export interface UserProfile {
  email: string;
  displayName: string;
  authProvider: AuthProvider;
  selectedLanguage: SupportedLanguage;
  subscriptionStatus: SubscriptionStatus;
  audioCuesEnabled?: boolean;
  gamesPlayedCount?: number;
  hasPromptedForReview?: boolean;
  premiumViaCode?: boolean;
  createdAt: Date;
  updatedAt: Date;
}
