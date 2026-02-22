import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Switch, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { ColoredTitle } from '../components/ui/ColoredTitle';
import { Icon } from '../components/ui/Icon';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { colors, spacing, borderRadius } from '../theme';
import { fontFamilies, fontSizes } from '../theme/typography';
import * as revenueCatService from '../services/subscription/revenueCatService';
import { useUserProfileStore } from '../stores/userProfileStore';
import type { RootScreenProps } from '../navigation/types';
import type { PlanId } from '../types/subscription';
import type { PurchasesPackage } from 'react-native-purchases';

const UNLOCK_PREMIUM_COLORS: Record<string, string[]> = {
  UNLOCK: ['#F4B8C1', '#F9E07F', '#A8D4E6', '#A8D8B9', '#C5B8D9', '#8ECFC0'],
  PREMIUM: [
    '#8ECFC0',
    '#A8D4E6',
    '#9DD5ED',
    '#F9E07F',
    '#A8D8B9',
    '#F5CDA7',
    '#F4B8C1',
  ],
};

const BENEFITS = [
  'UNLIMITED GAME CREATION',
  'MULTI-LANGUAGE SUPPORT',
  'GET THE LATEST LEARNING PACKS',
] as const;


export const StartTrialModal: React.FC<RootScreenProps<'StartTrial'>> = ({
  navigation,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('annual');
  const [trialEnabled, setTrialEnabled] = useState(true);
  const [annualPackage, setAnnualPackage] = useState<PurchasesPackage | null>(null);
  const [monthlyPackage, setMonthlyPackage] = useState<PurchasesPackage | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    const fetchOfferings = async () => {
      const offerings = await revenueCatService.getOfferings();
      if (offerings?.current) {
        setAnnualPackage(offerings.current.annual ?? null);
        setMonthlyPackage(offerings.current.monthly ?? null);
      }
    };
    fetchOfferings();
  }, []);

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const handleSelectPlan = (plan: PlanId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlan(plan);
  };

  const handleToggleTrial = (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTrialEnabled(value);
  };

  const handleContinue = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const pkg = selectedPlan === 'annual' ? annualPackage : monthlyPackage;
    if (!pkg) {
      Alert.alert('Not Available', 'Subscription packages are loading. Please try again.');
      return;
    }
    setIsPurchasing(true);
    try {
      const info = await revenueCatService.purchasePackage(pkg);
      if (revenueCatService.isPremium(info)) {
        useUserProfileStore.getState().setSubscriptionStatus('premium');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      }
    } catch (e: unknown) {
      const isCancelled =
        e && typeof e === 'object' && 'userCancelled' in e && (e as { userCancelled: boolean }).userCancelled;
      if (!isCancelled) {
        Alert.alert('Purchase Failed', 'Something went wrong. Please try again.');
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRestoring(true);
    try {
      const info = await revenueCatService.restorePurchases();
      if (revenueCatService.isPremium(info)) {
        useUserProfileStore.getState().setSubscriptionStatus('premium');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      } else {
        Alert.alert('No Purchases Found', 'We couldn\'t find any previous purchases to restore.');
      }
    } catch {
      Alert.alert('Restore Failed', 'Something went wrong. Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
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
        <ColoredTitle
          text="UNLOCK PREMIUM"
          fontSize={38}
          lineHeight={46}
          letterColors={UNLOCK_PREMIUM_COLORS}
          style={styles.titleContainer}
        />

        {/* Subtitle */}
        <Text style={styles.subtitle}>
          ENJOY THESE BENEFITS WHEN YOU UPGRADE TO THE PREMIUM PLAN.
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

        {/* Trial toggle */}
        <View style={styles.trialRow}>
          <Text style={styles.trialLabel}>ENABLE 7-DAY FREE TRIAL</Text>
          <Switch
            value={trialEnabled}
            onValueChange={handleToggleTrial}
            trackColor={{ false: '#DFE6E9', true: '#A8D8B9' }}
            thumbColor={trialEnabled ? '#06D6A0' : '#B2BEC3'}
          />
        </View>

        {/* Plan cards */}
        <View style={styles.plansContainer}>
          {/* Yearly */}
          <Pressable
            onPress={() => handleSelectPlan('annual')}
            style={[
              styles.planCard,
              selectedPlan === 'annual' && styles.planCardSelected,
            ]}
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
                {selectedPlan === 'annual' && (
                  <View style={styles.radioInner} />
                )}
              </View>
              <Text style={styles.planName}>YEARLY</Text>
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>-20%</Text>
              </View>
            </View>
            <Text style={styles.planPrice}>
              {annualPackage?.product.priceString ?? '$47.99'}/YEAR
            </Text>
          </Pressable>

          {/* Monthly */}
          <Pressable
            onPress={() => handleSelectPlan('monthly')}
            style={[
              styles.planCard,
              selectedPlan === 'monthly' && styles.planCardSelected,
            ]}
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
                {selectedPlan === 'monthly' && (
                  <View style={styles.radioInner} />
                )}
              </View>
              <Text style={styles.planName}>MONTHLY</Text>
            </View>
            <Text style={styles.planPrice}>
              {monthlyPackage?.product.priceString ?? '$4.99'}/MONTH
            </Text>
          </Pressable>
        </View>

        {/* Disclaimer */}
        <Text style={styles.disclaimer}>
          NO CHARGES YET. CANCEL ANYTIME.
        </Text>

        {/* Continue button */}
        <Pressable
          onPress={handleContinue}
          disabled={isPurchasing || isRestoring}
          style={({ pressed }) => [
            styles.continueButton,
            (isPurchasing || isRestoring) && styles.continueButtonDisabled,
            pressed && !(isPurchasing || isRestoring) && styles.continueButtonPressed,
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

        {/* Restore purchase */}
        <Pressable
          onPress={handleRestore}
          disabled={isPurchasing || isRestoring}
          accessibilityLabel="Restore purchase"
          accessibilityRole="link"
          style={styles.restoreContainer}
        >
          <Text style={styles.restoreText}>
            {isRestoring ? 'RESTORING...' : 'RESTORE PURCHASE'}
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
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
    marginBottom: spacing.md,
  },
  // Subtitle
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  // Benefits
  benefitsContainer: {
    marginBottom: spacing.lg,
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
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    flex: 1,
  },
  // Trial toggle
  trialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F0E1',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  trialLabel: {
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  // Plan cards
  plansContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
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
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#8ECFC0',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#8ECFC0',
  },
  planName: {
    fontFamily: fontFamilies.title,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  discountBadge: {
    backgroundColor: '#FFD166',
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  discountText: {
    fontFamily: fontFamilies.title,
    fontSize: fontSizes.sm,
    color: '#8B7E5A',
  },
  planPrice: {
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  // Disclaimer
  disclaimer: {
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  // Continue button
  continueButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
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
    fontFamily: fontFamilies.title,
    fontSize: fontSizes.xl,
    color: '#FFFFFF',
  },
  // Restore
  restoreContainer: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  restoreText: {
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
