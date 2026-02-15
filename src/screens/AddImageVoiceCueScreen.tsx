import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActionSheetIOS, Platform } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/TextInput';
import { Typography } from '../components/ui/Typography';
import { Modal } from '../components/ui/Modal';
import { Icon } from '../components/ui/Icon';
import { AudioRecordButton } from '../components/game/AudioRecordButton';
import { ImagePickerButton } from '../components/game/ImagePickerButton';
import * as Haptics from 'expo-haptics';
import { imagePicker } from '../services/media';
import { colors, spacing, borderRadius } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useGameCreationStore, TileCount } from '../stores/gameCreationStore';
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

const kidsIllustration = require('../../assets/images/kids_illustration.png');

const LETTER_COLORS: Record<string, string[]> = {
  BRIGHT: ['#F4B8C1', '#F9E07F', '#A8D4E6', '#A8D8B9', '#C5B8D9', '#8ECFC0'],
  SPROUTS: [
    '#8ECFC0',
    '#A8D4E6',
    '#9DD5ED',
    '#F9E07F',
    '#A8D8B9',
    '#F5CDA7',
    '#A8D8B9',
  ],
};

const ColoredTitle: React.FC<{ text: string }> = ({ text }) => {
  const words = text.split(' ');
  return (
    <View>
      {words.map((word, wordIdx) => {
        const wordColors = LETTER_COLORS[word] || [];
        return (
          <View key={wordIdx} style={styles.titleWordRow}>
            {word.split('').map((char, charIdx) => (
              <Text
                key={charIdx}
                style={[
                  styles.titleChar,
                  { color: wordColors[charIdx] || '#C5B8D9' },
                ]}
              >
                {char}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
};

export const AddImageVoiceCueScreen: React.FC<AddImageVoiceCueScreenProps> = ({
  navigation,
}) => {
  const tiles = useGameCreationStore((s) => s.tiles);
  const tileCount = useGameCreationStore((s) => s.tileCount);
  const setTileCount = useGameCreationStore((s) => s.setTileCount);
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
  const [showLabelInput, setShowLabelInput] = useState(false);

  const TILE_COUNT_OPTIONS: TileCount[] = [4, 6, 9];

  const handleTileCountChange = useCallback(
    (count: TileCount) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setTileCount(count);
    },
    [setTileCount],
  );

  const selectedTile =
    selectedTileIndex !== null ? tiles[selectedTileIndex] : null;

  const showImagePicker = useCallback(
    (index: number) => {
      const launchCamera = async () => {
        try {
          const uri = await imagePicker.takePhoto();
          if (uri) {
            setTileImage(index, uri);
            setSelectedTileIndex(index);
            setShowTileEditor(true);
          }
        } catch {
          Alert.alert('Error', 'Could not open camera. Please try again.');
        }
      };
      const launchLibrary = async () => {
        try {
          const uri = await imagePicker.pickFromLibrary();
          if (uri) {
            setTileImage(index, uri);
            setSelectedTileIndex(index);
            setShowTileEditor(true);
          }
        } catch {
          Alert.alert('Error', 'Could not open photo library. Please try again.');
        }
      };

      if (Platform.OS === 'ios') {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            options: ['Take Photo', 'Choose from Library', 'Cancel'],
            cancelButtonIndex: 2,
          },
          (buttonIndex) => {
            if (buttonIndex === 0) launchCamera();
            if (buttonIndex === 1) launchLibrary();
          },
        );
      } else {
        Alert.alert('Add Image', 'Choose a source', [
          { text: 'Take Photo', onPress: launchCamera },
          { text: 'Choose from Library', onPress: launchLibrary },
          { text: 'Cancel', style: 'cancel' },
        ]);
      }
    },
    [setTileImage],
  );

  const handleTilePress = useCallback(
    (index: number) => {
      const tile = tiles[index];
      if (tile.imageUri) {
        // Already has an image — open the editor modal
        setSelectedTileIndex(index);
        setShowLabelInput(!!tile.label.trim());
        setShowTileEditor(true);
      } else {
        // Empty tile — go straight to image picker
        showImagePicker(index);
      }
    },
    [tiles, showImagePicker],
  );

  const handleCloseTileEditor = useCallback(() => {
    setShowTileEditor(false);
    setSelectedTileIndex(null);
    setShowLabelInput(false);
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
        `All ${tileCount} tiles need an image and either a voice recording or a label.`,
      );
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const game = toCustomGame();
    addGame(game);
    resetCreation();
    navigation.navigate('MainScreen');
  }, [isComplete, tileCount, toCustomGame, addGame, resetCreation, navigation]);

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

  // Dynamic tile sizing: 2 columns for 4/6, 3 columns for 9
  const gridColumns = tileCount === 9 ? 3 : 2;
  const tileSize = tileCount === 9 ? 100 : tileCount === 6 ? 130 : 140;

  return (
    <ScreenContainer testID="add-image-voice-cue-screen" edges={['top', 'left', 'right', 'bottom']}>
      {/* Title section */}
      <View style={styles.titleSection}>
        <View style={styles.titleRow}>
          <ColoredTitle text="BRIGHT SPROUTS" />
          <Image
            source={kidsIllustration}
            style={styles.kidsImage}
            contentFit="contain"
          />
        </View>
      </View>

      {/* Tile grid */}
      <View style={styles.content}>
        <Text style={styles.promptText}>
          ADD YOUR OWN PHOTOS AND VOICE{'\n'}CUES TO CREATE YOUR OWN.
        </Text>

        {/* Tile count selector */}
        <View style={styles.tileCountRow}>
          {TILE_COUNT_OPTIONS.map((count) => (
            <Pressable
              key={count}
              onPress={() => handleTileCountChange(count)}
              style={[
                styles.tileCountOption,
                tileCount === count && styles.tileCountOptionSelected,
              ]}
              accessibilityLabel={`${count} tiles`}
              accessibilityRole="button"
              accessibilityState={{ selected: tileCount === count }}
            >
              <Text
                style={[
                  styles.tileCountText,
                  tileCount === count && styles.tileCountTextSelected,
                ]}
              >
                {count} TILES
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.tileGrid, { maxWidth: gridColumns * tileSize + spacing.md * (gridColumns + 1) }]}>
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
                    { width: tileSize, height: tileSize },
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
                      <Icon name="plus" size={32} color="#C8C8C8" />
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

        {/* Finished button */}
        <Pressable
          onPress={handleSaveGame}
          disabled={!isComplete()}
          style={({ pressed }) => [
            styles.finishedButton,
            !isComplete() && styles.finishedButtonDisabled,
            pressed && isComplete() && styles.finishedButtonPressed,
          ]}
          accessibilityLabel="Finished"
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.finishedButtonText,
              !isComplete() && styles.finishedButtonTextDisabled,
            ]}
          >
            FINISHED
          </Text>
        </Pressable>
      </View>

      {/* Back button - bottom left */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          handleBack();
        }}
        style={styles.backButton}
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
        dismissable={!selectedTile?.imageUri || !!(selectedTile?.audioUri || selectedTile?.label.trim())}
      >
        {selectedTile && selectedTileIndex !== null && (
          <View style={styles.editorContent}>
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

                {/* Collapsible label fallback */}
                {showLabelInput ? (
                  <>
                    <View style={styles.labelHeaderRow}>
                      <Typography
                        variant="caption"
                        color={colors.textSecondary}
                      >
                        Text label (used for text-to-speech)
                      </Typography>
                      <Pressable
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                          setTileLabel(selectedTileIndex, '');
                          setShowLabelInput(false);
                        }}
                        accessibilityLabel="Hide label input"
                        accessibilityRole="button"
                      >
                        <Text style={styles.labelHideText}>Hide</Text>
                      </Pressable>
                    </View>
                    <TextInput
                      value={selectedTile.label}
                      onChangeText={(text) =>
                        setTileLabel(selectedTileIndex, text)
                      }
                      placeholder="e.g., cat, mama, ball"
                      accessibilityLabel="Tile label"
                    />
                  </>
                ) : (
                  <Pressable
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      setShowLabelInput(true);
                    }}
                    style={styles.labelToggle}
                    accessibilityLabel="Type a label instead"
                    accessibilityRole="button"
                  >
                    <Text style={styles.labelToggleText}>
                      Or type a label instead
                    </Text>
                  </Pressable>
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
  titleSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: 60,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleWordRow: {
    flexDirection: 'row',
  },
  titleChar: {
    fontFamily: fontFamilies.title,
    fontSize: 36,
    lineHeight: 42,
  },
  kidsImage: {
    width: 90,
    height: 86,
    marginLeft: spacing.sm,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    paddingTop: 36,
  },
  promptText: {
    fontFamily: fontFamilies.regular,
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    letterSpacing: 0.5,
  },
  tileCountRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  tileCountOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  tileCountOptionSelected: {
    backgroundColor: '#D4ECE8',
  },
  tileCountText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tileCountTextSelected: {
    color: '#6BA89E',
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
  },
  tile: {
    borderRadius: 16,
    backgroundColor: colors.surface,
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
  finishedButton: {
    marginTop: spacing.xl,
    backgroundColor: '#D4ECE8',
    paddingVertical: 16,
    paddingHorizontal: 60,
    borderRadius: 12,
    alignItems: 'center',
  },
  finishedButtonPressed: {
    backgroundColor: '#BFE0DA',
  },
  finishedButtonDisabled: {
    opacity: 0.5,
  },
  finishedButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 18,
    fontWeight: '600',
    color: '#6BA89E',
    letterSpacing: 1,
  },
  finishedButtonTextDisabled: {
    color: '#A0C5BF',
  },
  backButton: {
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
  labelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  labelHideText: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.textLight,
    textDecorationLine: 'underline',
  },
  labelToggle: {
    marginTop: spacing.md,
    alignSelf: 'center',
    paddingVertical: spacing.sm,
  },
  labelToggleText: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.textLight,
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
