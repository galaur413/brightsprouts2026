import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Typography } from '../ui/Typography';
import { Button } from '../ui/Button';
import { colors, spacing, borderRadius } from '../../theme';

interface CelebrationOverlayProps {
  visible: boolean;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

const StarIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Path
      d="M50 5 L61.8 38.2 L97.6 38.2 L68.9 58.8 L80.7 92 L50 71.4 L19.3 92 L31.1 58.8 L2.4 38.2 L38.2 38.2 Z"
      fill={color}
    />
  </Svg>
);

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CONFETTI_COUNT = 12;

interface ConfettiPiece {
  x: number;
  delay: number;
  color: string;
  size: number;
}

const confettiPieces: ConfettiPiece[] = Array.from(
  { length: CONFETTI_COUNT },
  (_, i) => ({
    x: (SCREEN_WIDTH / (CONFETTI_COUNT + 1)) * (i + 1),
    delay: i * 100,
    color: colors.ballColors[i % colors.ballColors.length],
    size: 10 + Math.random() * 10,
  }),
);

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  visible,
  onPlayAgain,
  onGoHome,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const confettiAnims = useRef(
    confettiPieces.map(() => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (visible) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          damping: 10,
          stiffness: 100,
          useNativeDriver: true,
        }),
        ...confettiAnims.map((anim, index) =>
          Animated.sequence([
            Animated.delay(confettiPieces[index].delay),
            Animated.timing(anim, {
              toValue: 1,
              duration: 1500,
              useNativeDriver: true,
            }),
          ]),
        ),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.5);
      confettiAnims.forEach((a) => a.setValue(0));
    }
  }, [visible, fadeAnim, scaleAnim, confettiAnims]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
      {/* Confetti particles */}
      {confettiPieces.map((piece, index) => {
        const translateY = confettiAnims[index].interpolate({
          inputRange: [0, 1],
          outputRange: [-50, SCREEN_HEIGHT + 50],
        });
        const rotate = confettiAnims[index].interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '720deg'],
        });
        const confettiOpacity = confettiAnims[index].interpolate({
          inputRange: [0, 0.2, 0.8, 1],
          outputRange: [0, 1, 1, 0],
        });
        return (
          <Animated.View
            key={index}
            style={[
              styles.confetti,
              {
                left: piece.x,
                width: piece.size,
                height: piece.size,
                backgroundColor: piece.color,
                borderRadius: piece.size / 2,
                opacity: confettiOpacity,
                transform: [{ translateY }, { rotate }],
              },
            ]}
          />
        );
      })}

      {/* Content card */}
      <Animated.View
        style={[
          styles.card,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.starsRow}>
          <StarIcon size={36} color={colors.ballColors[0]} />
          <StarIcon size={36} color={colors.ballColors[1]} />
          <StarIcon size={36} color={colors.ballColors[2]} />
        </View>

        <Typography
          variant="h1"
          color={colors.primary}
          align="center"
          style={styles.title}
        >
          Great Job!
        </Typography>

        <Typography
          variant="body"
          color={colors.textSecondary}
          align="center"
          style={styles.subtitle}
        >
          You found them all!
        </Typography>

        <Button
          onPress={onPlayAgain}
          size="lg"
          accessibilityLabel="Play again"
          style={styles.button}
        >
          Play Again
        </Button>

        <Button
          onPress={onGoHome}
          variant="outline"
          size="lg"
          accessibilityLabel="Back to home"
          style={styles.button}
        >
          Back to Home
        </Button>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  confetti: {
    position: 'absolute',
    top: 0,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    width: SCREEN_WIDTH * 0.85,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    marginBottom: spacing.sm,
  },
  subtitle: {
    marginBottom: spacing.xl,
  },
  button: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
});
