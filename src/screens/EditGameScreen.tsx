import React, { useState, useEffect, useCallback } from 'react';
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
  const [coverImageUri, setCoverImageUri] = useState('');
  const [editTiles, setEditTiles] = useState<EditableTile[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(
    null,
  );
  const [showTileEditor, setShowTileEditor] = useState(false);

  // Load game data
  useEffect(() => {
    const game = getGame(gameId);
    if (game) {
      setGameName(game.name);
      setCoverImageUri(game.coverImageUrl);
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

  const handleCoverImageSelected = useCallback(
    (uri: string) => {
      setCoverImageUri(uri);
      markChanged();
    },
    [markChanged],
  );

  const handleTilePress = useCallback((index: number) => {
    setSelectedTileIndex(index);
    setShowTileEditor(true);
  }, []);

  const handleCloseTileEditor = useCallback(() => {
    setShowTileEditor(false);
    setSelectedTileIndex(null);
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
      coverImageUrl: coverImageUri,
      coverImageThumbnailUrl: coverImageUri,
      tiles: gameTiles,
      isComplete: allComplete,
    });

    navigation.goBack();
  }, [
    gameName,
    coverImageUri,
    editTiles,
    gameId,
    updateGame,
    navigation,
  ]);

  const handleBack = useCallback(() => {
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
        <Header title="Edit Game" showBack onBack={() => navigation.goBack()} />
        <View style={styles.content}>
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
      <Header title="Edit Game" showBack onBack={handleBack} />
      <View style={styles.content}>
        <TextInput
          label="Game Name"
          value={gameName}
          onChangeText={handleNameChange}
          placeholder="Game name"
          error={nameError}
          accessibilityLabel="Game name input"
        />

        <Typography
          variant="bodyBold"
          color={colors.textPrimary}
          style={styles.sectionLabel}
        >
          Cover Image
        </Typography>
        <View style={styles.coverImageContainer}>
          <ImagePickerButton
            imageUri={coverImageUri || null}
            onImageSelected={handleCoverImageSelected}
            size={160}
            label="Change Cover"
          />
        </View>

        <Typography
          variant="bodyBold"
          color={colors.textPrimary}
          style={styles.sectionLabel}
        >
          Tiles
        </Typography>
        <View style={styles.tileGrid}>
          {editTiles.map((tile) => {
            const hasImage = !!tile.imageUri;
            const hasAudioOrLabel = !!(tile.audioUri || tile.label.trim());
            const isTileComplete = hasImage && hasAudioOrLabel;

            return (
              <Pressable
                key={tile.index}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  handleTilePress(tile.index);
                }}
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
                      <Icon name="plus" size={24} color={colors.textLight} />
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
          onPress={handleSave}
          size="lg"
          accessibilityLabel="Save game changes"
          style={styles.saveButton}
        >
          Save Changes
        </Button>

        <Button
          onPress={handleBack}
          variant="outline"
          accessibilityLabel="Cancel editing"
          style={styles.cancelButton}
        >
          Cancel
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
                  Voice Recording (optional)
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

                <Typography
                  variant="bodyBold"
                  color={colors.textPrimary}
                  style={styles.editorLabel}
                >
                  Label
                </Typography>
                <TextInput
                  value={selectedTile.label}
                  onChangeText={(text) =>
                    updateTile(selectedTileIndex, { label: text })
                  }
                  placeholder="e.g., cat, mama, ball"
                  accessibilityLabel="Tile label"
                />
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
  },
  sectionLabel: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  coverImageContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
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
    marginTop: spacing.md,
  },
  cancelButton: {
    marginTop: spacing.sm,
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
