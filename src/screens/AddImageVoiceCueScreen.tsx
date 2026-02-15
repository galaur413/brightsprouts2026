import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, Alert } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/TextInput';
import { Typography } from '../components/ui/Typography';
import { Modal } from '../components/ui/Modal';
import { Icon } from '../components/ui/Icon';
import { AudioRecordButton } from '../components/game/AudioRecordButton';
import { ImagePickerButton } from '../components/game/ImagePickerButton';
import * as Haptics from 'expo-haptics';
import { colors, spacing, borderRadius } from '../theme';
import { useGameCreationStore } from '../stores/gameCreationStore';
import { useGameStore } from '../stores/gameStore';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  RootStackParamList,
  MainStackParamList,
} from '../navigation/types';

type AddImageVoiceCueScreenProps = CompositeScreenProps<
  NativeStackScreenProps<MainStackParamList, 'AddImageVoiceCue'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const AddImageVoiceCueScreen: React.FC<AddImageVoiceCueScreenProps> = ({
  navigation,
}) => {
  const tiles = useGameCreationStore((s) => s.tiles);
  const setTileImage = useGameCreationStore((s) => s.setTileImage);
  const setTileAudio = useGameCreationStore((s) => s.setTileAudio);
  const setTileLabel = useGameCreationStore((s) => s.setTileLabel);
  const clearTile = useGameCreationStore((s) => s.clearTile);
  const isComplete = useGameCreationStore((s) => s.isComplete);
  const toCustomGame = useGameCreationStore((s) => s.toCustomGame);
  const resetCreation = useGameCreationStore((s) => s.reset);
  const addGame = useGameStore((s) => s.addGame);

  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(
    null,
  );
  const [showTileEditor, setShowTileEditor] = useState(false);

  const selectedTile =
    selectedTileIndex !== null ? tiles[selectedTileIndex] : null;

  const completedTileCount = tiles.filter(
    (t) => t.imageUri && (t.audioUri || t.label.trim()),
  ).length;

  const handleTilePress = useCallback((index: number) => {
    setSelectedTileIndex(index);
    setShowTileEditor(true);
  }, []);

  const handleCloseTileEditor = useCallback(() => {
    setShowTileEditor(false);
    setSelectedTileIndex(null);
  }, []);

  const handleClearSelectedTile = useCallback(() => {
    if (selectedTileIndex !== null) {
      Alert.alert('Clear Tile?', 'Remove image and audio for this tile?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            clearTile(selectedTileIndex);
            handleCloseTileEditor();
          },
        },
      ]);
    }
  }, [selectedTileIndex, clearTile, handleCloseTileEditor]);

  const handleSaveGame = useCallback(() => {
    if (!isComplete()) {
      Alert.alert(
        'Incomplete Game',
        'All 9 tiles need an image and either a voice recording or a label.',
      );
      return;
    }

    const game = toCustomGame();
    addGame(game);
    resetCreation();
    navigation.navigate('MainScreen');
  }, [isComplete, toCustomGame, addGame, resetCreation, navigation]);

  const handleBack = useCallback(() => {
    const hasData = tiles.some((t) => t.imageUri || t.audioUri || t.label);
    if (hasData) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved tile data. Go back anyway?',
        [
          { text: 'Stay', style: 'cancel' },
          {
            text: 'Go Back',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } else {
      navigation.goBack();
    }
  }, [tiles, navigation]);

  return (
    <ScreenContainer scrollable testID="add-image-voice-cue-screen">
      <Header
        title="Add Images & Voice Cues"
        showBack
        onBack={handleBack}
      />
      <View style={styles.content}>
        <View style={styles.progressContainer}>
          <Typography variant="caption" color={colors.textSecondary}>
            Step 2 of 2
          </Typography>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '100%' }]} />
          </View>
        </View>

        <Typography
          variant="body"
          color={colors.textSecondary}
          style={styles.instruction}
        >
          Tap each tile to add an image and voice cue ({completedTileCount}/9
          complete)
        </Typography>

        <View style={styles.tileGrid}>
          {tiles.map((tile, index) => {
            const hasImage = !!tile.imageUri;
            const hasAudioOrLabel = !!(tile.audioUri || tile.label.trim());
            const isTileComplete = hasImage && hasAudioOrLabel;

            return (
              <Pressable
                key={index}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  handleTilePress(index);
                }}
                accessibilityLabel={`Tile ${index + 1}${isTileComplete ? ', complete' : ''}`}
                accessibilityRole="button"
                style={({ pressed }) => [pressed && styles.tilePressed]}
              >
                <View
                  style={[
                    styles.tile,
                    isTileComplete && styles.tileComplete,
                  ]}
                >
                  {tile.imageUri ? (
                    <Image
                      source={{ uri: tile.imageUri }}
                      style={styles.tileImage}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.tilePlaceholder}>
                      <Icon name="plus" size={24} color={colors.textLight} />
                      <Typography variant="small" color={colors.textLight}>
                        {index + 1}
                      </Typography>
                    </View>
                  )}
                  {isTileComplete && (
                    <View style={styles.checkBadge}>
                      <Icon
                        name="check"
                        size={12}
                        color={colors.textOnPrimary}
                      />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Button
          onPress={handleSaveGame}
          size="lg"
          disabled={!isComplete()}
          accessibilityLabel="Save game"
          style={styles.saveButton}
        >
          Save Game
        </Button>
      </View>

      {/* Tile editor modal */}
      <Modal
        visible={showTileEditor}
        onClose={handleCloseTileEditor}
        title={`Tile ${selectedTileIndex !== null ? selectedTileIndex + 1 : ''}`}
      >
        {selectedTile && selectedTileIndex !== null && (
          <View style={styles.editorContent}>
            <Typography
              variant="bodyBold"
              color={colors.textPrimary}
              style={styles.editorLabel}
            >
              Image
            </Typography>
            <View style={styles.editorImageContainer}>
              <ImagePickerButton
                imageUri={selectedTile.imageUri}
                onImageSelected={(uri) => setTileImage(selectedTileIndex, uri)}
                size={100}
                label="Add Image"
              />
            </View>

            {selectedTile.imageUri && (
              <>
                <Typography
                  variant="bodyBold"
                  color={colors.textPrimary}
                  style={styles.editorLabel}
                >
                  Voice Recording (optional)
                </Typography>
                <AudioRecordButton
                  audioUri={selectedTile.audioUri}
                  onRecordingComplete={(uri) =>
                    setTileAudio(selectedTileIndex, uri)
                  }
                  onClear={() =>
                    useGameCreationStore
                      .getState()
                      .setTileAudio(selectedTileIndex, '')
                  }
                />

                <Typography
                  variant="bodyBold"
                  color={colors.textPrimary}
                  style={styles.editorLabel}
                >
                  Label (used for TTS if no recording)
                </Typography>
                <TextInput
                  value={selectedTile.label}
                  onChangeText={(text) =>
                    setTileLabel(selectedTileIndex, text)
                  }
                  placeholder="e.g., cat, mama, ball"
                  accessibilityLabel="Tile label"
                />

                {!selectedTile.audioUri && !selectedTile.label.trim() && (
                  <Typography
                    variant="caption"
                    color={colors.error}
                    style={styles.editorHint}
                  >
                    Add a recording or label for this tile
                  </Typography>
                )}
              </>
            )}

            <View style={styles.editorActions}>
              {selectedTile.imageUri && (
                <Button
                  onPress={handleClearSelectedTile}
                  variant="ghost"
                  accessibilityLabel="Clear tile"
                  style={styles.editorActionButton}
                >
                  Clear Tile
                </Button>
              )}
              <Button
                onPress={handleCloseTileEditor}
                accessibilityLabel="Done editing tile"
                style={styles.editorActionButton}
              >
                Done
              </Button>
            </View>
          </View>
        )}
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    alignItems: 'center',
  },
  progressContainer: {
    alignSelf: 'stretch',
    marginBottom: spacing.md,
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
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  instruction: {
    marginBottom: spacing.lg,
    alignSelf: 'flex-start',
  },
  tileGrid: {
    width: 280,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  tile: {
    width: 84,
    height: 84,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
    position: 'relative',
  },
  tileComplete: {
    borderStyle: 'solid',
    borderColor: colors.correctGreen,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tilePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tilePressed: {
    opacity: 0.7,
  },
  checkBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.correctGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    alignSelf: 'stretch',
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
  },
  editorContent: {
    paddingTop: spacing.sm,
  },
  editorLabel: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  editorImageContainer: {
    alignItems: 'center',
  },
  editorHint: {
    marginTop: spacing.xs,
  },
  editorActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  editorActionButton: {
    flex: 1,
  },
});
