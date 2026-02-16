import React, { useEffect, useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Typography } from '../ui/Typography';
import { colors, borderRadius, spacing } from '../../theme';

const CheckmarkIcon: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Path
      d="M20 55 L40 75 L80 25"
      stroke="#A8D8B9"
      strokeWidth={14}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

const XMarkIcon: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Path
      d="M25 25 L75 75 M75 25 L25 75"
      stroke="#E8A0A0"
      strokeWidth={14}
      strokeLinecap="round"
      fill="none"
    />
  </Svg>
);

interface GameTileProps {
  imageUri?: string | number;
  label: string;
  isCompleted: boolean;
  isIncorrect: boolean;
  onPress: () => void;
  disabled: boolean;
  size?: number;
}

export const GameTile: React.FC<GameTileProps> = ({
  imageUri,
  label,
  isCompleted,
  isIncorrect,
  onPress,
  disabled,
  size = 96,
}) => {
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isIncorrect) {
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
  }, [isIncorrect, shakeAnim]);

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
        <View
          style={[
            styles.container,
            {
              width: size,
              height: size,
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
          {(isCompleted || isIncorrect) && (
            <View style={styles.overlayWrapper}>
              <View style={styles.overlayBackdrop} />
              <View style={styles.overlayIcon}>
                {isCompleted ? (
                  <CheckmarkIcon size={size * 0.55} />
                ) : (
                  <XMarkIcon size={size * 0.55} />
                )}
              </View>
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    margin: spacing.xs,
  },
  container: {
    borderRadius: borderRadius.xl,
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
  overlayWrapper: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  overlayIcon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
