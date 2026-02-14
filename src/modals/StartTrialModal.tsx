import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { colors, spacing } from '../theme';
import type { RootScreenProps } from '../navigation/types';

const FEATURES = [
  'Unlimited custom games',
  'All bundled game packs',
  'Multi-language support',
  'No ads',
] as const;

export const StartTrialModal: React.FC<RootScreenProps<'StartTrial'>> = ({
  navigation,
  route,
}) => {
  const { feature } = route.params;

  const handleStartTrial = () => {
    navigation.goBack();
  };

  const handleNotNow = () => {
    navigation.goBack();
  };

  return (
    <ScreenContainer testID="start-trial-modal">
      <Header
        title="Try BrightSprouts Premium Free!"
        showBack
        onBack={handleNotNow}
      />
      <View style={styles.content}>
        {feature && (
          <Typography
            variant="caption"
            color={colors.primary}
            style={styles.featureTag}
          >
            Triggered by: {feature}
          </Typography>
        )}

        <Typography
          variant="h2"
          align="center"
          style={styles.headline}
        >
          Get 7 days free, then $4.99/month
        </Typography>

        <Card variant="outlined" style={styles.featureCard}>
          {FEATURES.map((featureItem) => (
            <View key={featureItem} style={styles.featureRow}>
              <Icon name="check" size={20} color={colors.accent} />
              <Typography
                variant="body"
                color={colors.textPrimary}
                style={styles.featureText}
              >
                {featureItem}
              </Typography>
            </View>
          ))}
        </Card>

        <View style={styles.buttonContainer}>
          <Button
            onPress={handleStartTrial}
            size="lg"
            accessibilityLabel="Start free trial"
            style={styles.trialButton}
          >
            Start Free Trial
          </Button>
          <Button
            onPress={handleNotNow}
            variant="ghost"
            accessibilityLabel="Not now"
          >
            Not Now
          </Button>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    justifyContent: 'center',
  },
  featureTag: {
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  headline: {
    marginBottom: spacing.xl,
  },
  featureCard: {
    marginBottom: spacing.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  featureText: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  buttonContainer: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  trialButton: {
    alignSelf: 'stretch',
  },
});
