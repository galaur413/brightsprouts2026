import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, typography, touchTargets } from '../../theme';
import { Icon } from '../ui/Icon';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  showBack?: boolean;
  rightAction?: React.ReactNode;
  testID?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onBack,
  showBack = false,
  rightAction,
  testID,
}) => {
  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.leftSlot}>
        {showBack && onBack && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onBack!();
            }}
            style={styles.backButton}
            accessibilityLabel="Go back"
            accessibilityRole="button"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="back" size={24} color={colors.textPrimary} />
          </Pressable>
        )}
      </View>

      <Text
        style={styles.title}
        numberOfLines={1}
        accessibilityRole="header"
      >
        {title}
      </Text>

      <View style={styles.rightSlot}>
        {rightAction || null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: touchTargets.comfortable,
    backgroundColor: colors.background,
  },
  leftSlot: {
    width: touchTargets.minimum,
    alignItems: 'flex-start',
  },
  rightSlot: {
    width: touchTargets.minimum,
    alignItems: 'flex-end',
  },
  backButton: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
});
