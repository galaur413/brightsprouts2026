import React, { useEffect, useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Typography } from '../ui/Typography';
import { colors, borderRadius, spacing } from '../../theme';

interface GameTileProps {
  imageUri?: string | number;
  label: string;
  isHighlighted: boolean;
  highlightColor: 'green' | 'red' | null;
  onPress: () => void;
  disabled: boolean;
  size?: number;
}

export const GameTile: React.FC<GameTileProps> = ({
  imageUri,
  label,
  isHighlighted,
  highlightColor,
  onPress,
  disabled,
  size = 96,
}) => {
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const borderAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isHighlighted && highlightColor === 'red') {
      // Shake animation for incorrect tap
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 8,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -8,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isHighlighted, highlightColor, shakeAnim]);

  useEffect(() => {
    if (isHighlighted) {
      Animated.timing(borderAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start();
    } else {
      borderAnim.setValue(0);
    }
  }, [isHighlighted, borderAnim]);

  const borderColorAnimated = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      colors.border,
      highlightColor === 'green' ? colors.correctGreen : colors.incorrectRed,
    ],
  });

  const borderWidthAnimated = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 4],
  });

  // Pick a pastel background based on label character code
  const labelHash = label
    .split('')
    .reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const bgColor =
    colors.ballColors[labelHash % colors.ballColors.length] + '30';

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          transform: [{ translateX: shakeAnim }],
        },
      ]}
    >
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onPress();
        }}
        disabled={disabled}
        accessibilityLabel={label}
        accessibilityRole="button"
        style={({ pressed }) => [pressed && !disabled && styles.pressed]}
      >
        <Animated.View
          style={[
            styles.container,
            {
              width: size,
              height: size,
              borderColor: borderColorAnimated,
              borderWidth: borderWidthAnimated,
              backgroundColor: imageUri ? colors.surface : bgColor,
            },
          ]}
        >
          {imageUri ? (
            <Image
              source={typeof imageUri === 'number' ? imageUri : { uri: imageUri }}
              style={styles.image}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.labelContainer}>
              <Typography
                variant="bodyBold"
                color={colors.textPrimary}
                align="center"
                numberOfLines={2}
              >
                {label}
              </Typography>
            </View>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    margin: spacing.xs,
  },
  container: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  labelContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
