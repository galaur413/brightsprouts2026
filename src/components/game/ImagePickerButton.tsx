import React from 'react';
import { View, Pressable, StyleSheet, Alert, ActionSheetIOS, Platform } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Icon } from '../ui/Icon';
import { Typography } from '../ui/Typography';
import { colors, spacing, borderRadius } from '../../theme';
import { imagePicker } from '../../services/media';

interface ImagePickerButtonProps {
  imageUri: string | null;
  onImageSelected: (uri: string) => void;
  onClear?: () => void;
  size?: number;
  label?: string;
}

export const ImagePickerButton: React.FC<ImagePickerButtonProps> = ({
  imageUri,
  onImageSelected,
  onClear,
  size = 120,
  label = 'Add Image',
}) => {
  const launchCamera = async () => {
    try {
      const uri = await imagePicker.takePhoto();
      if (uri) onImageSelected(uri);
    } catch (err) {
      console.warn('[ImagePicker] Camera error:', err);
      Alert.alert('Error', 'Could not open camera. Please try again.');
    }
  };

  const launchLibrary = async () => {
    try {
      const uri = await imagePicker.pickFromLibrary();
      if (uri) onImageSelected(uri);
    } catch (err) {
      console.warn('[ImagePicker] Library error:', err);
      Alert.alert('Error', 'Could not open photo library. Please try again.');
    }
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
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
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={handlePress}
        accessibilityLabel={imageUri ? 'Change image' : label}
        accessibilityRole="button"
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <View
          style={[
            styles.container,
            {
              width: size,
              height: size,
            },
            !imageUri && styles.emptyContainer,
          ]}
        >
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={[styles.image, { width: size, height: size }]}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.placeholder}>
              <Icon name="camera" size={28} color={colors.textLight} />
              <Typography
                variant="caption"
                color={colors.textLight}
                style={styles.placeholderText}
              >
                {label}
              </Typography>
            </View>
          )}
        </View>
      </Pressable>

      {imageUri && onClear && (
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onClear();
          }}
          style={styles.clearButton}
          accessibilityLabel="Remove image"
          accessibilityRole="button"
        >
          <Icon name="x" size={14} color={colors.textOnPrimary} />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  container: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  emptyContainer: {
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  image: {
    borderRadius: borderRadius.md,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    marginTop: spacing.xs,
  },
  pressed: {
    opacity: 0.8,
  },
  clearButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
});
