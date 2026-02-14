import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/TextInput';
import { Typography } from '../components/ui/Typography';
import { ImagePickerButton } from '../components/game/ImagePickerButton';
import { colors, spacing } from '../theme';
import { useGameCreationStore } from '../stores/gameCreationStore';
import type { MainScreenProps } from '../navigation/types';

export const CreateGameScreen: React.FC<MainScreenProps<'CreateGame'>> = ({
  navigation,
}) => {
  const name = useGameCreationStore((s) => s.name);
  const coverImageUri = useGameCreationStore((s) => s.coverImageUri);
  const setName = useGameCreationStore((s) => s.setName);
  const setCoverImage = useGameCreationStore((s) => s.setCoverImage);
  const reset = useGameCreationStore((s) => s.reset);

  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const isNextEnabled = name.trim().length >= 1 && !!coverImageUri;

  const validateName = useCallback(
    (value: string) => {
      setName(value);
      if (value.trim().length === 0) {
        setNameError('Game name is required');
      } else if (value.trim().length > 50) {
        setNameError('Game name must be 50 characters or fewer');
      } else {
        setNameError(undefined);
      }
    },
    [setName],
  );

  const handleNext = useCallback(() => {
    if (!isNextEnabled) return;
    // Navigate to step 2 with a temporary gameId
    navigation.navigate('AddImageVoiceCue', { gameId: 'new' });
  }, [isNextEnabled, navigation]);

  const handleCancel = useCallback(() => {
    if (name.trim() || coverImageUri) {
      Alert.alert(
        'Discard Game?',
        'Are you sure you want to discard this game? Your progress will be lost.',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              reset();
              navigation.goBack();
            },
          },
        ],
      );
    } else {
      reset();
      navigation.goBack();
    }
  }, [name, coverImageUri, reset, navigation]);

  return (
    <ScreenContainer scrollable testID="create-game-screen">
      <Header title="Create Game" showBack onBack={handleCancel} />
      <View style={styles.content}>
        <View style={styles.progressContainer}>
          <Typography variant="caption" color={colors.textSecondary}>
            Step 1 of 2
          </Typography>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '50%' }]} />
          </View>
        </View>

        <TextInput
          label="Game Name"
          value={name}
          onChangeText={validateName}
          placeholder="e.g., My Family, Farm Animals"
          error={nameError}
          helperText="Give your game a fun name (1-50 characters)"
          accessibilityLabel="Game name input"
          testID="game-name-input"
        />

        <Typography
          variant="bodyBold"
          color={colors.textPrimary}
          style={styles.coverLabel}
        >
          Cover Image
        </Typography>

        <View style={styles.coverImageContainer}>
          <ImagePickerButton
            imageUri={coverImageUri}
            onImageSelected={setCoverImage}
            onClear={() => useGameCreationStore.getState().setCoverImage('')}
            size={200}
            label="Add Cover Image"
          />
        </View>

        {!coverImageUri && (
          <Typography
            variant="caption"
            color={colors.textSecondary}
            align="center"
            style={styles.coverHint}
          >
            Choose a cover image for your game
          </Typography>
        )}

        <Button
          onPress={handleNext}
          size="lg"
          disabled={!isNextEnabled}
          accessibilityLabel="Next step"
          style={styles.nextButton}
        >
          Next
        </Button>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  progressContainer: {
    marginBottom: spacing.lg,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.borderLight,
    borderRadius: 2,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  coverLabel: {
    marginBottom: spacing.sm,
  },
  coverImageContainer: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  coverHint: {
    marginBottom: spacing.md,
  },
  nextButton: {
    marginTop: spacing.lg,
  },
});
