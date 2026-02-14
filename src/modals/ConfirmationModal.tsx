import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { colors, spacing } from '../theme';
import type { RootScreenProps } from '../navigation/types';

export const ConfirmationModal: React.FC<
  RootScreenProps<'Confirmation'>
> = ({ navigation, route }) => {
  const { title, message, onConfirm } = route.params;

  const handleConfirm = () => {
    onConfirm();
    navigation.goBack();
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  return (
    <ScreenContainer testID="confirmation-modal">
      <Header title={title} />
      <View style={styles.content}>
        <Typography
          variant="body"
          color={colors.textSecondary}
          align="center"
          style={styles.message}
        >
          {message}
        </Typography>

        <View style={styles.buttonRow}>
          <Button
            onPress={handleCancel}
            variant="outline"
            accessibilityLabel="Cancel"
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            onPress={handleConfirm}
            accessibilityLabel="Confirm"
            style={styles.button}
          >
            Confirm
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
    justifyContent: 'center',
  },
  message: {
    marginBottom: spacing.xl,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
});
