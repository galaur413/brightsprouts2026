import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Card } from '../components/ui/Card';
import { colors, spacing, borderRadius } from '../theme';
import type { RootScreenProps } from '../navigation/types';

export const PlanSelectionModal: React.FC<
  RootScreenProps<'PlanSelection'>
> = ({ navigation }) => {
  const handleSubscribe = () => {
    navigation.goBack();
  };

  const handleRestore = () => {
    navigation.goBack();
  };

  return (
    <ScreenContainer testID="plan-selection-modal">
      <Header
        title="Choose Your Plan"
        showBack
        onBack={() => navigation.goBack()}
      />
      <View style={styles.content}>
        <View style={styles.planContainer}>
          <Card variant="outlined" style={styles.planCard}>
            <Typography variant="h3" align="center">
              Monthly
            </Typography>
            <Typography
              variant="hero"
              color={colors.primary}
              align="center"
              style={styles.price}
            >
              $4.99
            </Typography>
            <Typography
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              per month
            </Typography>
            <Button
              onPress={handleSubscribe}
              accessibilityLabel="Subscribe to monthly plan"
              style={styles.subscribeButton}
            >
              Subscribe
            </Button>
          </Card>

          <Card variant="outlined" style={{ ...styles.planCard, ...styles.planCardHighlighted }}>
            <View style={styles.bestValueBadge}>
              <Typography variant="small" color={colors.textOnPrimary}>
                Best Value
              </Typography>
            </View>
            <Typography variant="h3" align="center">
              Annual
            </Typography>
            <Typography
              variant="hero"
              color={colors.primary}
              align="center"
              style={styles.price}
            >
              $39.99
            </Typography>
            <Typography
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              per year (save 33%)
            </Typography>
            <Button
              onPress={handleSubscribe}
              accessibilityLabel="Subscribe to annual plan"
              style={styles.subscribeButton}
            >
              Subscribe
            </Button>
          </Card>
        </View>

        <Pressable
          onPress={handleRestore}
          accessibilityLabel="Restore purchases"
          accessibilityRole="link"
          style={styles.restoreContainer}
        >
          <Typography variant="body" color={colors.primary}>
            Restore Purchases
          </Typography>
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
    justifyContent: 'center',
  },
  planContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  planCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  planCardHighlighted: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  bestValueBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  price: {
    marginVertical: spacing.xs,
  },
  subscribeButton: {
    marginTop: spacing.md,
    alignSelf: 'stretch',
  },
  restoreContainer: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
});
