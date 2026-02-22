import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import type { RootScreenProps } from '../navigation/types';

export const ConfirmationModal: React.FC<
  RootScreenProps<'Confirmation'>
> = ({ navigation, route }) => {
  const { title, message, onConfirm } = route.params;

  const handleConfirm = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onConfirm();
    navigation.goBack();
  };

  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  return (
    <ScreenContainer testID="confirmation-modal">
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleCancel}
            style={({ pressed }) => [
              styles.button,
              styles.cancelButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityLabel="Cancel"
            accessibilityRole="button"
          >
            <Text style={styles.cancelButtonText}>CANCEL</Text>
          </Pressable>
          <Pressable
            onPress={handleConfirm}
            style={({ pressed }) => [
              styles.button,
              styles.confirmButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityLabel="Confirm"
            accessibilityRole="button"
          >
            <Text style={styles.confirmButtonText}>CONFIRM</Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamilies.title,
    fontSize: 24,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  message: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F0E1',
  },
  confirmButton: {
    backgroundColor: '#8ECFC0',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  cancelButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 16,
    color: '#8B7E5A',
  },
  confirmButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 16,
    color: '#FFFFFF',
  },
});
