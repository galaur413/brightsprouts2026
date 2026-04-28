import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Platform, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ParentalGateOverlay } from '../components/ui/ParentalGateOverlay';
import { PolicyViewerModal } from '../components/ui/PolicyViewerModal';
import { colors, spacing, borderRadius } from '../theme';
import { ralewayStyle, fontSizes } from '../theme/typography';
import * as iapService from '../services/subscription/iapService';
import type { IAPProduct } from '../services/subscription/iapService';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useAuthStore } from '../stores/authStore';
import { useGameStore } from '../stores/gameStore';
import { migrateDeviceGames } from '../utils/migrateDeviceGames';
import { debugLog } from '../utils/debugLog';
import type { RootScreenProps } from '../navigation/types';
import type { PlanId } from '../types/subscription';

const BENEFITS = [
  'UNLIMITED GAME CREATION',
  'MULTI-LANGUAGE SUPPORT',
  'GET THE LATEST LEARNING PACKS',
] as const;

export const StartTrialModal: React.FC<RootScreenProps<'StartTrial'>> = ({ navigation }) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('annual');
  const [annualProduct, setAnnualProduct] = useState<IAPProduct | null>(null);
  const [monthlyProduct, setMonthlyProduct] = useState<IAPProduct | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [activeProvider, setActiveProvider] = useState<'apple' | 'google' | null>(null);
  const [showGate, setShowGate] = useState(false);
  const [pendingAction, setPendingAction] = useState<'continue' | 'apple' | 'google' | null>(null);
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const storeSignInWithApple = useAuthStore((s) => s.signInWithApple);
  const storeSignInWithGoogle = useAuthStore((s) => s.signInWithGoogle);

  useFocusEffect(
    useCallback(() => {
      const loadProducts = async () => {
        await iapService.initialize();
        const { annual, monthly } = await iapService.fetchSubscriptionProducts();
        setAnnualProduct(annual);
        setMonthlyProduct(monthly);
      };
      loadProducts();
    }, []),
  );

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const handleSelectPlan = (plan: PlanId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlan(plan);
  };

  // Purchase-only handler (already authenticated)
  const handleContinue = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Guard: check if user is already subscribed (stale cache may show "free")
    setIsPurchasing(true);
    try {
      const alreadyPremium = await iapService.checkCurrentPremiumStatus();
      if (alreadyPremium) {
        useUserProfileStore.getState().setSubscriptionStatus('premium');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Already Subscribed', 'Your premium subscription is active!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
        setIsPurchasing(false);
        return;
      }
    } catch {
      // Check failed — proceed with purchase attempt
    }

    const product = selectedPlan === 'annual' ? annualProduct : monthlyProduct;
    debugLog.info(
      '[Purchase] handleContinue — plan:',
      selectedPlan,
      'product:',
      product?.id ?? 'null',
    );
    if (!product) {
      Alert.alert('Not Available', 'Subscription products are loading. Please try again.');
      setIsPurchasing(false);
      return;
    }
    try {
      await iapService.executePurchase(product.id);
      useUserProfileStore.getState().setSubscriptionStatus('premium');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (e: unknown) {
      const isCancelled =
        e &&
        typeof e === 'object' &&
        'userCancelled' in e &&
        (e as { userCancelled: boolean }).userCancelled;
      debugLog.warn('[Purchase] handleContinue error — cancelled:', isCancelled, 'error:', e);
      if (!isCancelled) {
        const msg = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
        // Detect "already owned" StoreKit error and treat as success
        if (msg.toLowerCase().includes('already')) {
          useUserProfileStore.getState().setSubscriptionStatus('premium');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          Alert.alert('Already Subscribed', 'Your premium subscription is active!', [
            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
        } else {
          Alert.alert('Purchase Failed', msg);
        }
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRestoring(true);
    try {
      const isPremium = await iapService.restorePurchases();
      if (isPremium) {
        useUserProfileStore.getState().setSubscriptionStatus('premium');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Purchase Restored', 'Your premium subscription has been restored!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('No Purchases Found', "We couldn't find any previous purchases to restore.");
      }
    } catch {
      Alert.alert('Restore Failed', 'Something went wrong. Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  // Auth + purchase combined (not yet authenticated)
  const handleContinueWithProvider = async (provider: 'apple' | 'google') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const localGames = [...useGameStore.getState().customGames];
    debugLog.info(
      '[Purchase] handleContinueWithProvider — provider:',
      provider,
      'localGames:',
      localGames.length,
    );

    setActiveProvider(provider);
    setIsPurchasing(true);
    try {
      debugLog.info('[Purchase] signing in with', provider, '...');
      if (provider === 'apple') {
        await storeSignInWithApple();
      } else {
        await storeSignInWithGoogle();
      }

      const userId = useAuthStore.getState().user?.uid;
      debugLog.info('[Purchase] auth complete — userId:', userId ?? 'none');
      if (userId && localGames.length > 0) {
        debugLog.info('[Purchase] migrating', localGames.length, 'local games...');
        await migrateDeviceGames(userId, localGames);
      }

      // Proceed with purchase
      const product = selectedPlan === 'annual' ? annualProduct : monthlyProduct;
      debugLog.info('[Purchase] selected product:', product?.id ?? 'null');
      if (!product) {
        Alert.alert('Not Available', 'Subscription products are loading. Please try again.');
        return;
      }

      await iapService.executePurchase(product.id);
      useUserProfileStore.getState().setSubscriptionStatus('premium');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (e: unknown) {
      const isCancelled =
        e &&
        typeof e === 'object' &&
        'userCancelled' in e &&
        (e as { userCancelled: boolean }).userCancelled;
      debugLog.warn(
        '[Purchase] handleContinueWithProvider error — cancelled:',
        isCancelled,
        'error:',
        e,
      );
      if (!isCancelled) {
        const msg = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
        Alert.alert('Error', msg);
      }
    } finally {
      setActiveProvider(null);
      setIsPurchasing(false);
    }
  };

  // Parental gate before purchase
  const requestPurchaseWithGate = (action: 'continue' | 'apple' | 'google') => {
    setPendingAction(action);
    setShowGate(true);
  };

  const handleGatePass = () => {
    setShowGate(false);
    const action = pendingAction;
    setPendingAction(null);
    if (action === 'continue') {
      handleContinue();
    } else if (action === 'apple') {
      handleContinueWithProvider('apple');
    } else if (action === 'google') {
      handleContinueWithProvider('google');
    }
  };

  const handleGateCancel = () => {
    setShowGate(false);
    setPendingAction(null);
  };

  const isBusy = isPurchasing || isRestoring;

  return (
    <View style={{ flex: 1 }}>
      <ScreenContainer testID="unlock-premium-modal" scrollable>
        <View style={styles.content}>
          {/* Close X */}
          <View style={styles.closeRow}>
            <Pressable
              onPress={handleClose}
              style={styles.closeButton}
              accessibilityLabel="Close"
              accessibilityRole="button"
            >
              <Icon name="x" size={18} color="#EF476F" />
            </Pressable>
          </View>

          {/* Title */}
          <View style={styles.titleContainer}>
            <Image
              source={require('../../assets/images/UNLOCK_PREMIUM.webp')}
              style={styles.titleImage}
              resizeMode="contain"
              accessibilityLabel="Unlock Premium"
            />
          </View>

          {/* Subtitle */}
          <Text style={styles.subtitle}>
            {'ENJOY THESE BENEFITS WHEN YOU\nUPGRADE TO THE PREMIUM PLAN.'}
          </Text>

          {/* Benefits */}
          <View style={styles.benefitsContainer}>
            {BENEFITS.map((benefit) => (
              <View key={benefit} style={styles.benefitRow}>
                <View style={styles.checkCircle}>
                  <Icon name="check" size={16} color="#FFFFFF" />
                </View>
                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>

          {/* Plan cards */}
          <View style={styles.plansContainer}>
            {/* Yearly */}
            <Pressable
              onPress={() => handleSelectPlan('annual')}
              style={[styles.planCard, selectedPlan === 'annual' && styles.planCardSelected]}
              accessibilityLabel="Yearly plan, $47.99 per year, 20% off"
              accessibilityRole="radio"
              accessibilityState={{ selected: selectedPlan === 'annual' }}
            >
              <View style={styles.planLeftSection}>
                <View
                  style={[
                    styles.radioOuter,
                    selectedPlan === 'annual' && styles.radioOuterSelected,
                  ]}
                >
                  {selectedPlan === 'annual' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.planName}>YEARLY</Text>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>-20%</Text>
                </View>
              </View>
              <Text style={styles.planPrice}>{annualProduct?.displayPrice ?? '$47.99'}/YEAR</Text>
            </Pressable>

            {/* Monthly */}
            <Pressable
              onPress={() => handleSelectPlan('monthly')}
              style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardSelected]}
              accessibilityLabel="Monthly plan, $4.99 per month"
              accessibilityRole="radio"
              accessibilityState={{ selected: selectedPlan === 'monthly' }}
            >
              <View style={styles.planLeftSection}>
                <View
                  style={[
                    styles.radioOuter,
                    selectedPlan === 'monthly' && styles.radioOuterSelected,
                  ]}
                >
                  {selectedPlan === 'monthly' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.planName}>MONTHLY</Text>
              </View>
              <Text style={styles.planPrice}>{monthlyProduct?.displayPrice ?? '$4.99'}/MONTH</Text>
            </Pressable>
          </View>

          {/* Auth-aware action buttons */}
          {isAuthenticated ? (
            <Pressable
              onPress={() => requestPurchaseWithGate('continue')}
              disabled={isBusy}
              style={({ pressed }) => [
                styles.continueButton,
                isBusy && styles.continueButtonDisabled,
                pressed && !isBusy && styles.continueButtonPressed,
              ]}
              accessibilityLabel="Continue"
              accessibilityRole="button"
            >
              {isPurchasing ? (
                <LoadingSpinner size="sm" color="#FFFFFF" />
              ) : (
                <Text style={styles.continueText}>CONTINUE</Text>
              )}
            </Pressable>
          ) : (
            <View style={styles.authButtonsContainer}>
              {Platform.OS === 'ios' ? (
                <Pressable
                  onPress={() => requestPurchaseWithGate('apple')}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.appleButton,
                    isBusy && styles.continueButtonDisabled,
                    pressed && !isBusy && styles.continueButtonPressed,
                  ]}
                  accessibilityLabel="Continue with Apple"
                  accessibilityRole="button"
                >
                  {activeProvider === 'apple' ? (
                    <LoadingSpinner size="sm" color="#FFFFFF" />
                  ) : (
                    <View style={styles.providerButtonContent}>
                      <Text style={styles.appleLogo}>{'\uF8FF'}</Text>
                      <Text style={styles.appleButtonText}>Continue with Apple</Text>
                    </View>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => requestPurchaseWithGate('google')}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.googleButton,
                    isBusy && styles.continueButtonDisabled,
                    pressed && !isBusy && styles.continueButtonPressed,
                  ]}
                  accessibilityLabel="Continue with Google"
                  accessibilityRole="button"
                >
                  {activeProvider === 'google' ? (
                    <LoadingSpinner size="sm" color="#000000" />
                  ) : (
                    <View style={styles.providerButtonContent}>
                      <Text style={styles.googleG}>G</Text>
                      <Text style={styles.googleButtonText}>CONTINUE WITH GOOGLE</Text>
                    </View>
                  )}
                </Pressable>
              )}
            </View>
          )}

          {/* Have a code? */}
          <Pressable
            onPress={() => navigation.navigate('RedeemCode')}
            disabled={isBusy}
            accessibilityLabel="Have a code?"
            accessibilityRole="link"
            style={styles.restoreContainer}
          >
            <Text style={styles.restoreText}>HAVE A CODE?</Text>
          </Pressable>

          {/* Restore purchase */}
          <Pressable
            onPress={handleRestore}
            disabled={isBusy}
            accessibilityLabel="Restore purchase"
            accessibilityRole="link"
            style={styles.restoreContainer}
          >
            <Text style={styles.restoreText}>
              {isRestoring ? 'RESTORING...' : 'RESTORE PURCHASE'}
            </Text>
          </Pressable>

          {/* Legal links (Guidelines 1.3 + 3.1.2(c)) */}
          <Text style={styles.legalLine}>
            {'By subscribing, you agree to our '}
            <Text
              style={styles.legalLink}
              onPress={() => setPolicyModal('terms')}
              accessibilityRole="button"
              accessibilityLabel="View Terms of Use"
            >
              Terms of Use
            </Text>
            {' and '}
            <Text
              style={styles.legalLink}
              onPress={() => setPolicyModal('privacy')}
              accessibilityRole="button"
              accessibilityLabel="View Privacy Policy"
            >
              Privacy Policy
            </Text>
            .
          </Text>
        </View>
      </ScreenContainer>
      <PolicyViewerModal
        visible={policyModal !== null}
        onClose={() => setPolicyModal(null)}
        policy={policyModal ?? 'privacy'}
      />
      <ParentalGateOverlay visible={showGate} onPass={handleGatePass} onCancel={handleGateCancel} />
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  // Close button
  closeRow: {
    alignItems: 'flex-end',
    marginBottom: spacing.sm,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FDE8EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Title
  titleContainer: {
    alignItems: 'center',
    marginBottom: -30,
  },
  titleImage: {
    width: '100%',
    height: 180,
  },
  // Subtitle
  subtitle: {
    fontSize: fontSizes.sm,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  // Benefits
  benefitsContainer: {
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  checkCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#8ECFC0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    fontSize: fontSizes.sm,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    flex: 1,
  },
  // Plan cards
  plansContainer: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  planCardSelected: {
    borderColor: '#8ECFC0',
    backgroundColor: '#F0FAF7',
  },
  planLeftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#8ECFC0',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8ECFC0',
  },
  planName: {
    fontSize: fontSizes.sm,
    ...ralewayStyle('700'),
    color: colors.textPrimary,
  },
  discountBadge: {
    backgroundColor: '#FFD166',
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  discountText: {
    fontSize: fontSizes.xs,
    ...ralewayStyle('700'),
    color: '#8B7E5A',
  },
  planPrice: {
    fontSize: fontSizes.xs,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
  },
  // Continue button (authenticated)
  continueButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: borderRadius.xl,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  continueButtonDisabled: {
    opacity: 0.6,
  },
  continueButtonPressed: {
    opacity: 0.8,
  },
  continueText: {
    fontSize: fontSizes.md,
    ...ralewayStyle('700'),
    color: '#FFFFFF',
  },
  // Auth buttons (not authenticated)
  authButtonsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  providerButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  appleButton: {
    backgroundColor: '#000000',
    borderRadius: borderRadius.xl,
    paddingVertical: 10,
    alignItems: 'center',
  },
  appleLogo: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  appleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    borderColor: '#E0D8C8',
    paddingVertical: 10,
    alignItems: 'center',
  },
  googleG: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleButtonText: {
    fontSize: fontSizes.md,
    ...ralewayStyle('700'),
    color: colors.textPrimary,
  },
  // Restore
  restoreContainer: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  restoreText: {
    fontSize: fontSizes.sm,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
  legalLine: {
    fontSize: fontSizes.xs,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  legalLink: {
    textDecorationLine: 'underline',
  },
});
