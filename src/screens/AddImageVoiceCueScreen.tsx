import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActionSheetIOS, Platform } from 'react-native';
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
import { imagePicker } from '../services/media';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { BrandLogo } from '../components/ui/BrandLogo';
import { colors, spacing, borderRadius } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { tabletScale } from '../utils/scaling';
import { useGameCreationStore, TileCount } from '../stores/gameCreationStore';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useAuthStore } from '../stores/authStore';
import { isFirebaseConfigured } from '../config/firebase';
import * as syncService from '../services/firebase/syncService';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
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
  const addGameLocal = useGameStore((s) => s.addGameLocal);
  const subscriptionStatus = useUserProfileStore((s) => s.subscriptionStatus);
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const isFree = subscriptionStatus === 'free';

  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(
    null,
  );
  const [showTileEditor, setShowTileEditor] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showLabelInput, setShowLabelInput] = useState(false);

  // Pre-request camera/library permissions on mount so taps are faster
  useEffect(() => {
    imagePicker.requestCameraPermission().catch(() => {});
  }, []);

  const TILE_COUNT_OPTIONS: TileCount[] = [4, 6, 9];

  const handleTileCountChange = useCallback(
    (count: TileCount) => {
      if (isFree && count > 4) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        rootNavigation.navigate('StartTrial', { feature: `${count}_tiles` });
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setTileCount(count);
    },
    [setTileCount, isFree, rootNavigation],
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

  const handleSaveGame = useCallback(async () => {
    if (!isComplete()) {
      Alert.alert(
        'Incomplete Game',
        `All ${tileCount} tiles need an image and either a voice recording or a label.`,
      );
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const game = toCustomGame();

    // Save locally only — cloud upload handled below via saveGameWithUpload
    addGameLocal(game);

    // Then attempt cloud upload if authenticated
    if (user && isFirebaseConfigured) {
      setIsUploading(true);
      try {
        const uploadedGame = await syncService.saveGameWithUpload(user.uid, game);
        // Update local state with cloud URLs (no cloud sync — already uploaded)
        useGameStore.setState((state) => ({
          customGames: state.customGames.map((g) =>
            g.id === game.id ? { ...g, ...uploadedGame, updatedAt: new Date() } : g,
          ),
        }));
      } catch {
        // Silent fail — game is already saved locally
        // Will sync on next app launch when auth is restored
      } finally {
        setIsUploading(false);
      }
    }

    resetCreation();
    navigation.navigate('MainScreen');
  }, [isComplete, tileCount, toCustomGame, addGameLocal, resetCreation, navigation, user]);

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
  const tileSize = tabletScale(tileCount === 9 ? 100 : tileCount === 6 ? 130 : 140);

  return (
    <ScreenContainer testID="add-image-voice-cue-screen" edges={['top', 'left', 'right', 'bottom']}>
      {/* Title section */}
      <View style={styles.titleSection}>
        <View style={styles.titleRow}>
          <BrandLogo height={tabletScale(140)} />
          <Image
            source={kidsIllustration}
            style={styles.kidsImage}
            contentFit="contain"
          />
        </View>
        <Text style={styles.subtitle}>THE LEARNING GAME YOU CREATE</Text>
      </View>

      {/* Tile grid */}
      <View style={styles.content}>
        <Text style={styles.promptText}>
          ADD YOUR OWN PHOTOS AND VOICE{'\n'}CUES TO CREATE YOUR OWN.
        </Text>

        {/* Tile count selector */}
        <View style={styles.tileCountRow}>
          {TILE_COUNT_OPTIONS.map((count) => {
            const isLocked = isFree && count > 4;
            return (
              <Pressable
                key={count}
                onPress={() => handleTileCountChange(count)}
                style={[
                  styles.tileCountOption,
                  tileCount === count && styles.tileCountOptionSelected,
                  isLocked && styles.tileCountOptionLocked,
                ]}
                accessibilityLabel={`${count} tiles${isLocked ? ', premium' : ''}`}
                accessibilityRole="button"
                accessibilityState={{ selected: tileCount === count }}
              >
                <View style={styles.tileCountInner}>
                  <Text
                    style={[
                      styles.tileCountText,
                      tileCount === count && styles.tileCountTextSelected,
                      isLocked && styles.tileCountTextLocked,
                    ]}
                  >
                    {count} TILES
                  </Text>
                  {isLocked && (
                    <View style={{ marginLeft: 4 }}>
                      <Icon name="lock" size={12} color="#B0A898" />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.tileGrid, { maxWidth: gridColumns * tileSize + spacing.md * (gridColumns + 1) }]}>
          {tiles.map((tile, index) => {
            const hasImage = !!tile.imageUri;
            const hasAudioOrLabel = !!tile.audioUri || !!tile.label.trim();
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
                      <Icon name="plus" size={tabletScale(32)} color="#C8C8C8" />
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
          disabled={!isComplete() || isUploading}
          style={({ pressed }) => [
            styles.finishedButton,
            (!isComplete() || isUploading) && styles.finishedButtonDisabled,
            pressed && isComplete() && !isUploading && styles.finishedButtonPressed,
          ]}
          accessibilityLabel="Finished"
          accessibilityRole="button"
        >
          {isUploading ? (
            <LoadingSpinner size="sm" color="#6BA89E" />
          ) : (
            <Text
              style={[
                styles.finishedButtonText,
                !isComplete() && styles.finishedButtonTextDisabled,
              ]}
            >
              FINISHED
            </Text>
          )}
        </Pressable>
      </View>

      {/* Upload overlay */}
      {isUploading && (
        <View style={styles.uploadOverlay}>
          <LoadingSpinner size="lg" color="#8ECFC0" />
          <Text style={styles.uploadOverlayText}>SAVING YOUR GAME...</Text>
        </View>
      )}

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
        dismissable={!selectedTile?.imageUri || !!selectedTile?.audioUri || !!selectedTile?.label.trim()}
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
                        setTileLabel(selectedTileIndex, text)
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
    paddingTop: 30,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kidsImage: {
    width: tabletScale(73),
    height: tabletScale(70),
    marginLeft: -12,
    marginTop: -5,
  },
  subtitle: {
    fontSize: tabletScale(13),
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: -20,
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    paddingTop: 16,
  },
  promptText: {
    fontSize: tabletScale(15),
    ...ralewayStyle('500'),
    lineHeight: tabletScale(22),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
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
    fontSize: tabletScale(14),
    ...ralewayStyle('500'),
    color: colors.textSecondary,
  },
  tileCountTextSelected: {
    color: '#6BA89E',
  },
  tileCountOptionLocked: {
    opacity: 0.6,
  },
  tileCountTextLocked: {
    color: '#B0A898',
  },
  tileCountInner: {
    flexDirection: 'row',
    alignItems: 'center',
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
    paddingVertical: tabletScale(16),
    paddingHorizontal: tabletScale(60),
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
    fontSize: tabletScale(18),
    ...ralewayStyle('600'),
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
    width: tabletScale(44),
    height: tabletScale(44),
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
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 248, 225, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  uploadOverlayText: {
    fontSize: 20,
    ...ralewayStyle('500'),
    color: '#6BA89E',
    marginTop: spacing.lg,
    letterSpacing: 1,
  },
});
