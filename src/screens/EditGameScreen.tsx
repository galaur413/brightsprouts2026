import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, TextInput as RNTextInput } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Modal } from '../components/ui/Modal';
import { Icon } from '../components/ui/Icon';
import { AudioRecordButton } from '../components/game/AudioRecordButton';
import { ImagePickerButton } from '../components/game/ImagePickerButton';
import { TextInput } from '../components/ui/TextInput';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useGameStore } from '../stores/gameStore';
import type { MainScreenProps } from '../navigation/types';
import type { GameTile } from '../types';

interface EditableTile {
  index: number;
  imageUri: string;
  audioUri: string;
  label: string;
}

export const EditGameScreen: React.FC<MainScreenProps<'EditGame'>> = ({
  navigation,
  route,
}) => {
  const { gameId } = route.params;
  const getGame = useGameStore((s) => s.getGame);
  const updateGame = useGameStore((s) => s.updateGame);

  const [gameName, setGameName] = useState('');
  const [editTiles, setEditTiles] = useState<EditableTile[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(
    null,
  );
  const [showTileEditor, setShowTileEditor] = useState(false);
  const [showLabelInput, setShowLabelInput] = useState(false);

  // Load game data
  useEffect(() => {
    const game = getGame(gameId);
    if (game) {
      setGameName(game.name);
      setEditTiles(
        game.tiles.map((t) => ({
          index: t.index,
          imageUri: t.imageUrl,
          audioUri: t.audioUrl || '',
          label: t.label,
        })),
      );
    }
  }, [gameId, getGame]);

  const selectedTile =
    selectedTileIndex !== null
      ? editTiles.find((t) => t.index === selectedTileIndex) || null
      : null;

  const markChanged = useCallback(() => {
    setHasChanges(true);
  }, []);

  const handleNameChange = useCallback(
    (value: string) => {
      Haptics.selectionAsync().catch(() => {});
      setGameName(value);
      markChanged();
      if (value.trim().length === 0) {
        setNameError('Game name is required');
      } else if (value.trim().length > 50) {
        setNameError('Game name must be 50 characters or fewer');
      } else {
        setNameError(undefined);
      }
    },
    [markChanged],
  );

  const handleTilePress = useCallback((index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const tile = editTiles.find((t) => t.index === index);
    setShowLabelInput(!!tile?.label.trim());
    setSelectedTileIndex(index);
    setShowTileEditor(true);
  }, [editTiles]);

  const handleCloseTileEditor = useCallback(() => {
    setShowTileEditor(false);
    setSelectedTileIndex(null);
    setShowLabelInput(false);
  }, []);

  const updateTile = useCallback(
    (index: number, updates: Partial<EditableTile>) => {
      setEditTiles((prev) =>
        prev.map((t) => (t.index === index ? { ...t, ...updates } : t)),
      );
      markChanged();
    },
    [markChanged],
  );

  const clearSelectedTile = useCallback(() => {
    if (selectedTileIndex !== null) {
      Alert.alert('Clear Tile?', 'Remove image and audio for this tile?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            updateTile(selectedTileIndex, {
              imageUri: '',
              audioUri: '',
              label: '',
            });
            handleCloseTileEditor();
          },
        },
      ]);
    }
  }, [selectedTileIndex, updateTile, handleCloseTileEditor]);

  const handleSave = useCallback(() => {
    if (gameName.trim().length === 0) {
      setNameError('Game name is required');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    const gameTiles: GameTile[] = editTiles.map((t) => ({
      index: t.index,
      imageUrl: t.imageUri,
      imageThumbnailUrl: t.imageUri,
      audioUrl: t.audioUri || undefined,
      label: t.label,
    }));

    const allComplete = gameTiles.every(
      (t) => t.imageUrl && (t.audioUrl || t.label.trim()),
    );

    updateGame(gameId, {
      name: gameName.trim(),
      tiles: gameTiles,
      isComplete: allComplete,
    });

    navigation.goBack();
  }, [
    gameName,
    editTiles,
    gameId,
    updateGame,
    navigation,
  ]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (hasChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Discard them?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } else {
      navigation.goBack();
    }
  }, [hasChanges, navigation]);

  const game = getGame(gameId);
  if (!game) {
    return (
      <ScreenContainer testID="edit-game-screen">
        <View style={styles.content}>
          <Text style={styles.screenTitle}>EDIT GAME</Text>
          <Typography
            variant="body"
            color={colors.textSecondary}
            align="center"
          >
            Game not found
          </Typography>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable testID="edit-game-screen">
      <View style={styles.content}>
        <Text style={styles.screenTitle}>EDIT GAME</Text>

        {/* Game name input */}
        <Text style={styles.inputLabel}>GAME NAME</Text>
        <RNTextInput
          value={gameName}
          onChangeText={handleNameChange}
          placeholder="Game name"
          placeholderTextColor="#B0A898"
          style={[styles.nameInput, nameError && styles.nameInputError]}
          accessibilityLabel="Game name input"
          maxLength={50}
        />
        {nameError && <Text style={styles.errorText}>{nameError}</Text>}

        <Text style={styles.sectionLabel}>TILES</Text>
        <View style={styles.tileGrid}>
          {editTiles.map((tile) => {
            const hasImage = !!tile.imageUri;
            const hasAudioOrLabel = !!(tile.audioUri || tile.label.trim());
            const isTileComplete = hasImage && hasAudioOrLabel;

            return (
              <Pressable
                key={tile.index}
                onPress={() => handleTilePress(tile.index)}
                accessibilityLabel={`Tile ${tile.index + 1}`}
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
                      <Icon name="plus" size={24} color="#C8C8C8" />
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

        {/* Buttons */}
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveButton,
            pressed && styles.saveButtonPressed,
          ]}
          accessibilityLabel="Save game changes"
          accessibilityRole="button"
        >
          <Text style={styles.saveButtonText}>SAVE CHANGES</Text>
        </Pressable>

        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.cancelButtonPressed,
          ]}
          accessibilityLabel="Cancel editing"
          accessibilityRole="button"
        >
          <Text style={styles.cancelButtonText}>CANCEL</Text>
        </Pressable>
      </View>

      {/* Back button */}
      <Pressable
        onPress={handleBack}
        style={styles.backButtonAbsolute}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={28} color="#8ECFC0" />
      </Pressable>

      {/* Tile editor modal */}
      <Modal
        visible={showTileEditor}
        onClose={handleCloseTileEditor}
        title=""
        dismissable={!selectedTile?.imageUri || !!selectedTile?.audioUri || !!selectedTile?.label.trim()}
      >
        {selectedTile && selectedTileIndex !== null && (
          <View style={styles.editorContent}>
            <View style={styles.editorImageContainer}>
              <ImagePickerButton
                imageUri={selectedTile.imageUri || null}
                onImageSelected={(uri) =>
                  updateTile(selectedTileIndex, { imageUri: uri })
                }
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
                  Record Your Voice
                </Typography>
                <Typography
                  variant="caption"
                  color={colors.textSecondary}
                  style={styles.editorHelperText}
                >
                  Say "______", "Where's _____?" or "Find ______?"
                </Typography>
                <AudioRecordButton
                  audioUri={selectedTile.audioUri || null}
                  onRecordingComplete={(uri) =>
                    updateTile(selectedTileIndex, { audioUri: uri })
                  }
                  onClear={() =>
                    updateTile(selectedTileIndex, { audioUri: '' })
                  }
                />

                {/* Collapsible label input */}
                {!showLabelInput ? (
                  <Pressable
                    onPress={() => setShowLabelInput(true)}
                    style={styles.labelToggle}
                  >
                    <Text style={styles.labelToggleText}>
                      Optionally add a text label
                    </Text>
                  </Pressable>
                ) : (
                  <View>
                    <View style={styles.labelHeaderRow}>
                      <Typography
                        variant="bodyBold"
                        color={colors.textPrimary}
                      >
                        Text label
                      </Typography>
                      <Pressable onPress={() => setShowLabelInput(false)}>
                        <Text style={styles.labelHideText}>Hide</Text>
                      </Pressable>
                    </View>
                    <TextInput
                      value={selectedTile.label}
                      onChangeText={(text) =>
                        updateTile(selectedTileIndex, { label: text })
                      }
                      placeholder='e.g., cat, mama, ball'
                      helperText="If you do not add audio, we will use text-to-speech"
                    />
                  </View>
                )}
              </>
            )}

            <View style={styles.editorActions}>
              {selectedTile.imageUri && (
                <Button
                  onPress={clearSelectedTile}
                  variant="ghost"
                  accessibilityLabel="Clear tile"
                  style={styles.editorActionButton}
                >
                  Clear Tile
                </Button>
              )}
              <Button
                onPress={handleCloseTileEditor}
                disabled={!!(selectedTile.imageUri && !selectedTile.audioUri && !selectedTile.label.trim())}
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
    paddingTop: 80,
  },
  screenTitle: {
    fontSize: 28,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  inputLabel: {
    fontSize: 12,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  nameInput: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    marginBottom: spacing.sm,
  },
  nameInputError: {
    borderColor: colors.error,
  },
  errorText: {
    fontSize: 12,
    ...ralewayStyle('500'),
    color: colors.error,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    fontSize: 14,
    ...ralewayStyle('600'),
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  tile: {
    width: 84,
    height: 84,
    borderRadius: 16,
    backgroundColor: '#F5F0E1',
    overflow: 'hidden',
    position: 'relative',
  },
  tileComplete: {
    borderWidth: 3,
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
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.correctGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  saveButtonPressed: {
    opacity: 0.8,
  },
  saveButtonText: {
    fontSize: 18,
    ...ralewayStyle('600'),
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  cancelButton: {
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 100,
  },
  cancelButtonPressed: {
    opacity: 0.8,
  },
  cancelButtonText: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: '#8B7E5A',
  },
  backButtonAbsolute: {
    position: 'absolute',
    bottom: 30,
    left: spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editorContent: {
    paddingTop: spacing.sm,
  },
  editorLabel: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  editorHelperText: {
    marginBottom: spacing.sm,
  },
  editorImageContainer: {
    alignItems: 'center',
  },
  labelToggle: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  labelToggleText: {
    ...ralewayStyle('500'),
    fontSize: 14,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  labelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  labelHideText: {
    ...ralewayStyle('500'),
    fontSize: 14,
    color: colors.primary,
    textDecorationLine: 'underline',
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
